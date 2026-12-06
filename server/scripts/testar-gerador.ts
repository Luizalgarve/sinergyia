// Teste do gerador SEM chamar a IA (custo zero).
//
//   npm run testar-gerador                 confere prompt, composição, checagem e custo
//   npm run testar-gerador -- --salvar     também grava os prompts montados em testes/saida/
//
// Monta o mapa real da Awake (testes/anamnese-awake.json → publicar_mapa num Postgres dentro do
// Node, como o testar-rls), monta o prompt de cada tipo de geração e roda a checagem automática
// em grades de exemplo, boas e ruins, inclusive de uma clínica (regras do CFO e do CFBM).
import { PGlite } from '@electric-sql/pglite'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { lerMetodo, lerNicho } from '../src/gerador/base.js'
import { composicaoDe, type ModoOperacao, type TipoGeracao } from '../src/gerador/composicao.js'
import { custoEstimado } from '../src/gerador/custo.js'
import { GradeSchema, type Criativo, type Grade } from '../src/gerador/esquema.js'
import { perfisDoMapa, promessasCansadas, type ConteudoMapa } from '../src/gerador/mapa.js'
import { montarPrompt } from '../src/gerador/prompt.js'
import { semelhanca, validarGrade, type Alerta } from '../src/gerador/validar.js'

const RAIZ_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const RAIZ_PROJETO = path.resolve(RAIZ_SERVER, '..')

const resultados: { grupo: string; descricao: string; ok: boolean; detalhe: string }[] = []
const registrar = (grupo: string, descricao: string, ok: boolean, detalhe = '') => resultados.push({ grupo, descricao, ok, detalhe })

async function mapaDaAwake(): Promise<ConteudoMapa> {
  const db = new PGlite()
  await db.exec(await readFile(path.join(RAIZ_SERVER, 'sql', 'teste', 'supabase_simulado.sql'), 'utf8'))
  const pasta = path.join(RAIZ_PROJETO, 'supabase', 'migrations')
  for (const nome of (await readdir(pasta)).filter((n) => n.endsWith('.sql')).sort()) {
    await db.exec(await readFile(path.join(pasta, nome), 'utf8'))
  }
  const dados = JSON.parse(await readFile(path.join(RAIZ_PROJETO, 'testes', 'anamnese-awake.json'), 'utf8')) as {
    negocio: Record<string, string>
    servicos: Record<string, string>[]
    respostas: Record<string, unknown>
  }
  const usuario = (await db.query<{ id: string }>(`INSERT INTO auth.users (email) VALUES ('awake@teste.local') RETURNING id`)).rows[0].id
  const comoUsuario = async <T>(sql: string, p: unknown[] = []) =>
    db.transaction(async (tx) => {
      await tx.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: usuario, role: 'authenticated' })])
      await tx.exec('SET LOCAL ROLE authenticated')
      return tx.query<T>(sql, p)
    })
  const negocio = (await comoUsuario<{ id: string }>('SELECT public.criar_conta($1, $1) AS id', [dados.negocio.nome])).rows[0].id
  await comoUsuario('UPDATE public.negocios SET nicho = $2, cidade = $3, modo_operacao = $4 WHERE id = $1', [negocio, dados.negocio.nicho, dados.negocio.cidade, dados.negocio.modo_operacao])
  for (const [ordem, s] of dados.servicos.entries()) {
    await comoUsuario('INSERT INTO public.servicos (negocio_id, nome, descricao, ordem) VALUES ($1, $2, $3, $4)', [negocio, s.nome, s.descricao ?? null, ordem])
  }
  for (const [chave, valor] of Object.entries(dados.respostas)) {
    await comoUsuario('SELECT public.salvar_resposta($1, (SELECT id FROM public.anamnese_perguntas WHERE chave = $2), $3::jsonb)', [negocio, chave, JSON.stringify(valor)])
  }
  await comoUsuario('SELECT public.publicar_mapa($1, null)', [negocio])
  const { rows } = await db.query<{ conteudo: ConteudoMapa }>('SELECT conteudo FROM public.mapas WHERE negocio_id = $1', [negocio])
  await db.close()
  return rows[0].conteudo
}

/** Um criativo de exemplo bem resolvido; os testes mudam só o que interessa. */
function criativo(parcial: Partial<Criativo> = {}): Criativo {
  return {
    nivel: 'C1',
    papel: 'fura-fila',
    formato: 'por que + como fazer',
    perfil: 'Profissional liberal',
    angulo: 'por que a gente esquece nomes na hora',
    motivo: 'M-C1-03a: assunto da vida da pessoa',
    cliche_evitado: 'você entende mas trava',
    teste_da_bolha: { outro_poderia_postar: false, tema_e_o_produto: false, salvaria_ou_compartilharia: true, explicacao: 'ok' },
    eixos: { emocao: 'curiosidade', linguagem_visual: 'encenação + fala para a câmera', quem_aparece: 'dono', tom: 'leve' },
    peca: 'reels',
    headlines: ['Você esqueceu o nome dela antes de soltar a mão.', 'v2', 'v3'],
    lettering: 'Por que a gente esquece o nome na hora',
    roteiro: [{ tempo: '0–3 s', imagem: 'aperto de mão', fala: 'Você esqueceu o nome dela.', texto_tela: '' }],
    layout_estatico: '',
    legenda: 'Siga para mais. Os 3 passos para lembrar nomes.',
    chamada_para_acao: 'Siga o perfil',
    servicos: [],
    referencia_usada: '',
    lacunas: [],
    fontes_a_conferir: [],
    conformidade: [],
    producao: 'celular',
    turbinar: '',
    ...parcial,
  }
}

const codigos = (alertas: Alerta[]) => alertas.map((a) => a.codigo)
const tem = (alertas: Alerta[], codigo: string, gravidade?: Alerta['gravidade']) =>
  alertas.some((a) => a.codigo === codigo && (!gravidade || a.gravidade === gravidade))

async function main() {
  const salvar = process.argv.includes('--salvar')
  const mapa = await mapaDaAwake()
  const metodo = await lerMetodo()
  const nicho = await lerNicho(mapa.negocio.nicho)

  // -------------------------------------------------------------------------
  // Mapa e prompt
  // -------------------------------------------------------------------------

  const perfis = perfisDoMapa(mapa)
  registrar('Mapa', 'lê os 6 perfis de público da Awake', perfis.length === 6, perfis.join(', '))
  const cansadas = promessasCansadas(mapa)
  registrar('Mapa', 'lê as promessas cansadas entre aspas', cansadas.includes('fale desde a primeira aula') && cansadas.length >= 6, `${cansadas.length} frases`)

  const textoLacuna = mapa.blocos.flatMap((bl) => bl.perguntas).find((p) => p.chave === 'casos')?.texto ?? 'pergunta de casos não encontrada'
  const tipos: [TipoGeracao, ModoOperacao][] = [
    ['ciclo', 'organico_turbinar'],
    ['ciclo', 'gerenciador'],
    ['fura_filas', 'organico_turbinar'],
    ['pontual', 'organico_turbinar'],
  ]
  for (const [tipo, modo] of tipos) {
    const composicao = composicaoDe(tipo, modo, 2)
    const prompt = montarPrompt({
      metodo,
      nicho,
      mapa,
      mapaVersao: 1,
      tipo,
      modo,
      composicao,
      perfis: tipo === 'pontual' ? ['Já estudou e trava'] : [],
      textoPedido: tipo === 'pontual' ? 'Objeção de preço para quem pergunta o valor antes de entender o método.' : '',
      referencias:
        tipo === 'fura_filas'
          ? [{ link: 'https://www.instagram.com/reel/exemplo', plataforma: 'instagram', nicho_origem: 'culinária', ficha: { ideia_central: 'erro comum + correção em 3 passos' }, observacao: null }]
          : [],
      historicoAngulos: tipo === 'ciclo' && modo === 'gerenciador' ? ['por que a gente esquece nomes na hora'] : [],
    })
    const sistema = prompt.system.map((b) => b.text).join('\n')
    const tudo = `${sistema}\n${prompt.usuario}`
    const nome = `${tipo}/${modo}`
    const estimativa = Math.round(tudo.length / 3.5)
    registrar('Prompt', `${nome}: o cache cobre instruções, método e nicho`, prompt.system.length === 3 && prompt.system[2].cache_control?.type === 'ephemeral' && !prompt.system[0].text.includes('Awake'))
    registrar('Prompt', `${nome}: traz o que fica fora dos anúncios e as restrições`, prompt.usuario.includes('Aula experimental') && prompt.usuario.includes('menos de 6 anos'))
    registrar('Prompt', `${nome}: traz as lacunas do mapa (ex.: casos reais)`, prompt.usuario.includes('Perguntas ainda sem resposta') && prompt.usuario.includes(`- ${textoLacuna}`))
    registrar('Prompt', `${nome}: pede ${composicao.quantidade} criativo(s)`, prompt.usuario.includes(composicao.descricao), `~${estimativa.toLocaleString('pt-BR')} tokens no total`)
    if (tipo === 'fura_filas') registrar('Prompt', `${nome}: traz a referência como dado do cliente`, prompt.usuario.includes('<referencia numero="1">'))
    if (modo === 'gerenciador') registrar('Prompt', `${nome}: traz o histórico de ângulos`, prompt.usuario.includes('esquece nomes'))
    if (salvar) {
      const pasta = path.join(RAIZ_PROJETO, 'testes', 'saida')
      await mkdir(pasta, { recursive: true })
      await writeFile(path.join(pasta, `prompt-${tipo}-${modo}.md`), `${sistema}\n\n=== MENSAGEM DO USUÁRIO ===\n\n${prompt.usuario}`, 'utf8')
    }
  }

  // -------------------------------------------------------------------------
  // Composição (M-GRADE)
  // -------------------------------------------------------------------------

  const g = composicaoDe('ciclo', 'gerenciador')
  registrar('Composição', 'gerenciador: 9 = 3 C1 + 3 C2 + 3 C3 (prova, objeção, urgência)', g.quantidade === 9 && g.vagas.filter((v) => v.nivel === 'C3').map((v) => v.papel).join(',') === 'prova,objeção,urgência')
  registrar('Composição', 'orgânico: 3 fura-filas + C2 + C3', composicaoDe('ciclo', 'organico_turbinar').vagas.filter((v) => v.papel === 'fura-fila').length === 3)
  registrar('Composição', 'pontual: de 1 a 3', composicaoDe('pontual', 'organico', 9).quantidade === 3 && composicaoDe('pontual', 'organico', 0).quantidade === 1)

  // -------------------------------------------------------------------------
  // Checagem automática
  // -------------------------------------------------------------------------

  const fura = composicaoDe('fura_filas', 'organico_turbinar')
  const boa: Grade = {
    diagnostico: 'ok',
    criativos: [
      criativo(),
      criativo({ angulo: 'o mito do sotaque perfeito', formato: 'lista', perfil: 'Jovem', eixos: { emocao: 'alívio', linguagem_visual: 'texto na tela', quem_aparece: 'só imagem', tom: 'provocativo' } }),
      criativo({ angulo: 'currículo: o que o recrutador lê primeiro', formato: 'como fazer', perfil: 'Urgência ou prazo', eixos: { emocao: 'ambição', linguagem_visual: 'tela dividida', quem_aparece: 'equipe', tom: 'sério' } }),
    ],
  }
  registrar('Checagem', 'o esquema aceita a grade de exemplo', GradeSchema.safeParse(boa).success)
  const vBoa = validarGrade(boa, fura, mapa, [])
  const alertasBoa = vBoa.porCriativo.flat().filter((a) => a.gravidade !== 'info')
  registrar('Checagem', 'grade boa: sem alerta de bloqueio ou aviso', vBoa.geracao.length === 0 && alertasBoa.length === 0, codigos(alertasBoa).join(', ') || 'nenhum')

  const repetida: Grade = { diagnostico: 'x', criativos: [criativo(), criativo({ headlines: ['outra headline'] }), criativo({ angulo: 'esquecer nomes na hora: por que acontece' })] }
  const vRep = validarGrade(repetida, fura, mapa, [])
  registrar('Checagem', 'mesmo conceito com outra headline: alerta de diversidade (M-DIV-01)', tem(vRep.porCriativo[1], 'M-DIV-01'))
  registrar('Checagem', 'ângulo parecido com outro da grade: alerta', tem(vRep.porCriativo[2], 'M-DIV-01'), `semelhança ${semelhanca('por que a gente esquece nomes na hora', 'esquecer nomes na hora: por que acontece').toFixed(2)}`)
  registrar('Checagem', 'grade com 2 de 3: alerta de composição', tem(validarGrade({ diagnostico: '', criativos: boa.criativos.slice(0, 2) }, fura, mapa, []).geracao, 'M-GRADE'))
  registrar('Checagem', 'ângulo do histórico: alerta de repetição (M-DIV-03)', tem(validarGrade(boa, fura, mapa, ['Por que a gente esquece nomes na hora']).porCriativo[0], 'M-DIV-03'))

  const ruim = (parcial: Partial<Criativo>) => validarGrade({ diagnostico: '', criativos: [criativo(parcial)] }, composicaoDe('pontual', 'organico', 1), mapa, []).porCriativo[0]
  registrar('Checagem', 'C1 reprovado no teste da bolha: bloqueio', tem(ruim({ teste_da_bolha: { outro_poderia_postar: true, tema_e_o_produto: true, salvaria_ou_compartilharia: false, explicacao: '' } }), 'M-C1-03a', 'bloqueio'))
  registrar('Checagem', 'C3 não passa pelo teste da bolha', !tem(ruim({ nivel: 'C3', teste_da_bolha: { outro_poderia_postar: true, tema_e_o_produto: true, salvaria_ou_compartilharia: false, explicacao: '' } }), 'M-C1-03a'))
  registrar('Checagem', 'promessa cansada do mapa no gancho: alerta', tem(ruim({ headlines: ['Fale desde a primeira aula!'] }), 'N-SAT'))
  registrar('Checagem', '"de R$ 300 por R$ 240": bloqueio', tem(ruim({ legenda: 'De R$ 300 por R$ 240 só este mês' }), 'M-CONF-01', 'bloqueio'))
  registrar('Checagem', '"resultado garantido": bloqueio', tem(ruim({ legenda: 'Resultado garantido em 6 meses' }), 'M-CONF-04', 'bloqueio'))
  registrar('Checagem', '"fluente em 6 meses": bloqueio', tem(ruim({ roteiro: [{ tempo: '0', imagem: '', fala: 'Fique fluente em 6 meses', texto_tela: '' }] }), 'M-CONF-04', 'bloqueio'))
  registrar('Checagem', 'escola pode falar em nivelamento gratuito e preço', !ruim({ legenda: 'Nivelamento gratuito. Turmas a partir de 12x R$ 240.' }).some((a) => a.gravidade === 'bloqueio'))
  registrar('Checagem', 'fontes a conferir e lacunas viram alerta', tem(ruim({ fontes_a_conferir: [{ afirmacao: 'x', fonte_sugerida: 'y' }], lacunas: ['[CASO REAL: ...]'] }), 'M-PRV'))

  // Clínica: dentista, biomédico e esteticista no mesmo negócio
  const clinica: ConteudoMapa = {
    negocio: { nome: 'Clínica', nicho: 'odonto-estetica', cidade: 'Bauru', modo_operacao: 'gerenciador' },
    blocos: [],
    servicos: [
      { id: '1', nome: 'Clareamento', descricao: null, profissao: 'Cirurgião-dentista', conselho: 'CRO', responsavel_tecnico: 'Dra. X', registro: 'CRO-SP 1' },
      { id: '2', nome: 'Toxina botulínica', descricao: null, profissao: 'Biomédico esteta', conselho: 'CRBM', responsavel_tecnico: null, registro: null },
      { id: '3', nome: 'Limpeza de pele', descricao: null, profissao: 'Esteticista', conselho: null, responsavel_tecnico: null, registro: null },
    ],
  }
  const naClinica = (parcial: Partial<Criativo>) =>
    validarGrade({ diagnostico: '', criativos: [criativo(parcial)] }, composicaoDe('pontual', 'gerenciador', 1), clinica, []).porCriativo[0]
  const precoDentista = naClinica({ servicos: ['Clareamento'], legenda: 'Clareamento em 10x de R$ 99' })
  registrar('Clínica', 'dentista com preço: bloqueio (CEO art. 44, I)', precoDentista.some((a) => a.codigo === 'N-OE-PROIB' && a.regra.includes('preço')))
  registrar('Clínica', 'dentista com avaliação grátis: bloqueio', tem(naClinica({ servicos: ['Clareamento'], legenda: 'Avaliação grátis' }), 'N-OE-PROIB', 'bloqueio'))
  registrar('Clínica', 'biomédico com promoção: bloqueio (CEB art. 11)', tem(naClinica({ servicos: ['Toxina botulínica'], legenda: 'Promoção de novembro' }), 'N-OE-PROIB', 'bloqueio'))
  registrar('Clínica', 'marca de toxina: bloqueio', tem(naClinica({ servicos: ['Toxina botulínica'], legenda: 'Aplicação de Botox' }), 'N-OE-PROIB', 'bloqueio'))
  registrar('Clínica', '"a melhor clínica": bloqueio', tem(naClinica({ headlines: ['A melhor clínica de Bauru'] }), 'N-OE-PROIB', 'bloqueio'))
  registrar('Clínica', 'antes e depois: aviso com a regra das imagens', tem(naClinica({ servicos: ['Clareamento'], layout_estatico: 'Antes e depois do clareamento' }), 'N-OE-IMG', 'aviso'))
  registrar('Clínica', 'serviço só de esteticista pode ter preço', !naClinica({ servicos: ['Limpeza de pele'], legenda: 'Limpeza de pele por R$ 120' }).some((a) => a.gravidade === 'bloqueio'))
  registrar('Clínica', 'criativo institucional segue a regra mais restritiva', tem(naClinica({ servicos: [], legenda: 'Tudo com 20% de desconto' }), 'N-OE-PROIB', 'bloqueio'))
  registrar('Clínica', 'pede a identificação do profissional (N-OE-ID)', tem(naClinica({ servicos: ['Clareamento'] }), 'N-OE-ID'))

  // -------------------------------------------------------------------------
  // Custo
  // -------------------------------------------------------------------------

  const custo = custoEstimado('claude-opus-5-5', { entrada: 10_000, cacheEscrita: 0, cacheLeitura: 20_000, saida: 15_000 })
  registrar('Custo', 'opus 5.5: 10 mil de entrada + 20 mil do cache + 15 mil de saída = US$ 0,344', Math.abs(custo - 0.344) < 1e-9, `US$ ${custo}`)

  // -------------------------------------------------------------------------
  // Relatório
  // -------------------------------------------------------------------------

  let grupo = ''
  for (const r of resultados) {
    if (r.grupo !== grupo) {
      grupo = r.grupo
      console.log(`\n${grupo}`)
    }
    console.log(`  ${r.ok ? 'ok   ' : 'FALHA'} ${r.descricao}${r.detalhe ? `  (${r.detalhe})` : ''}`)
  }
  const falhas = resultados.filter((r) => !r.ok).length
  console.log(`\n${resultados.length - falhas} de ${resultados.length} verificações passaram.`)
  if (salvar) console.log('Prompts gravados em testes/saida/.')
  if (falhas > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
