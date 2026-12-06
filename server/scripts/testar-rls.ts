// Teste de isolamento no BANCO (RLS e permissões), sem Docker e sem Supabase.
//
//   npm run testar-rls
//
// Sobe um Postgres dentro do Node (PGlite), simula o mínimo do Supabase (server/sql/teste/
// supabase_simulado.sql), aplica TODAS as migrações de supabase/migrations em ordem e confere,
// como anon, como dois empresários de contas diferentes e como superadmin, que ninguém vê nem
// altera o que não é seu.
//
// Não substitui o teste completo (npm run testar-isolamento), que roda contra o Supabase local de
// verdade, com login e com a API. Serve para pegar erro de RLS cedo, a cada migração nova.
import { PGlite } from '@electric-sql/pglite'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const RAIZ_PROJETO = path.resolve(RAIZ_SERVER, '..')
const PASTA_MIGRACOES = path.join(RAIZ_PROJETO, 'supabase', 'migrations')

interface Resultado {
  grupo: string
  descricao: string
  ok: boolean
  detalhe: string
}
const resultados: Resultado[] = []

function registrar(grupo: string, descricao: string, ok: boolean, detalhe = '') {
  resultados.push({ grupo, descricao, ok, detalhe })
}

type Quem = { papel: 'anon' } | { papel: 'authenticated'; usuario: string }

async function main() {
  const db = new PGlite()

  // -------------------------------------------------------------------------
  // Preparação: Supabase simulado + migrações
  // -------------------------------------------------------------------------

  await db.exec(await readFile(path.join(RAIZ_SERVER, 'sql', 'teste', 'supabase_simulado.sql'), 'utf8'))

  const migracoes = (await readdir(PASTA_MIGRACOES)).filter((nome) => nome.endsWith('.sql')).sort()
  if (migracoes.length === 0) throw new Error('Nenhuma migração em supabase/migrations.')
  for (const nome of migracoes) {
    try {
      await db.exec(await readFile(path.join(PASTA_MIGRACOES, nome), 'utf8'))
    } catch (err) {
      throw new Error(`A migração ${nome} falhou: ${(err as Error).message}`)
    }
  }
  console.log(`Migrações aplicadas: ${migracoes.length}\n`)

  /** Roda uma consulta como anon ou como um usuário logado, dentro de uma transação desfeita no fim. */
  async function como<T = Record<string, unknown>>(quem: Quem, sql: string, parametros: unknown[] = []) {
    return db.transaction(async (tx) => {
      const claims = quem.papel === 'authenticated' ? JSON.stringify({ sub: quem.usuario, role: 'authenticated' }) : ''
      await tx.query(`SELECT set_config('request.jwt.claims', $1, true)`, [claims])
      await tx.exec(`SET LOCAL ROLE ${quem.papel}`)
      const resultado = await tx.query<T>(sql, parametros)
      // Desfaz sempre: cada verificação parte do mesmo estado
      await tx.rollback()
      return resultado
    })
  }

  /** Igual a como(), mas grava (para montar o cenário). */
  async function comoGravando<T = Record<string, unknown>>(quem: Quem, sql: string, parametros: unknown[] = []) {
    return db.transaction(async (tx) => {
      const claims = quem.papel === 'authenticated' ? JSON.stringify({ sub: quem.usuario, role: 'authenticated' }) : ''
      await tx.query(`SELECT set_config('request.jwt.claims', $1, true)`, [claims])
      await tx.exec(`SET LOCAL ROLE ${quem.papel}`)
      return tx.query<T>(sql, parametros)
    })
  }

  /** A operação precisa ser recusada com erro. */
  async function esperarErro(grupo: string, descricao: string, quem: Quem, sql: string, parametros: unknown[] = []) {
    try {
      await como(quem, sql, parametros)
      registrar(grupo, descricao, false, 'foi ACEITO')
    } catch (err) {
      registrar(grupo, descricao, true, `recusado (${(err as Error).message.slice(0, 70)})`)
    }
  }

  /** A operação não pode alcançar nenhuma linha (erro também vale). */
  async function esperarNada(grupo: string, descricao: string, quem: Quem, sql: string, parametros: unknown[] = []) {
    try {
      const { rows, affectedRows } = await como(quem, sql, parametros)
      const alcancadas = Math.max(rows.length, affectedRows ?? 0)
      registrar(grupo, descricao, alcancadas === 0, `${alcancadas} linha(s)`)
    } catch (err) {
      registrar(grupo, descricao, true, `recusado (${(err as Error).message.slice(0, 70)})`)
    }
  }

  /** A consulta precisa devolver exatamente N linhas. */
  async function esperarLinhas(grupo: string, descricao: string, quem: Quem, esperado: number, sql: string, parametros: unknown[] = []) {
    try {
      const { rows, affectedRows } = await como(quem, sql, parametros)
      const linhas = rows.length > 0 ? rows.length : (affectedRows ?? 0)
      registrar(grupo, descricao, linhas === esperado, `${linhas} linha(s), esperado ${esperado}`)
    } catch (err) {
      registrar(grupo, descricao, false, `ERRO: ${(err as Error).message.slice(0, 70)}`)
    }
  }

  // -------------------------------------------------------------------------
  // Cenário: empresários A e B (contas diferentes), um usuário sem conta e o superadmin
  // -------------------------------------------------------------------------

  const usuarios = await db.query<{ id: string; email: string }>(`
    INSERT INTO auth.users (email, raw_user_meta_data) VALUES
      ('a@teste.local', '{"nome":"Empresário A"}'),
      ('b@teste.local', '{"nome":"Empresário B"}'),
      ('semconta@teste.local', '{}'),
      ('super@teste.local', '{"nome":"Superadmin"}')
    RETURNING id, email`)
  const id = (email: string) => usuarios.rows.find((u) => u.email === email)!.id
  const A: Quem = { papel: 'authenticated', usuario: id('a@teste.local') }
  const B: Quem = { papel: 'authenticated', usuario: id('b@teste.local') }
  const semConta: Quem = { papel: 'authenticated', usuario: id('semconta@teste.local') }
  const superadmin: Quem = { papel: 'authenticated', usuario: id('super@teste.local') }
  const anon: Quem = { papel: 'anon' }

  const perfis = await db.query<{ total: number }>('SELECT count(*)::int AS total FROM public.perfis')
  registrar('Cadastro', 'todo usuário novo ganha um perfil', perfis.rows[0].total === 4, `${perfis.rows[0].total} perfis`)

  // O superadmin só pode ser marcado direto no banco (aqui, como dono do banco)
  await db.query('UPDATE public.perfis SET eh_superadmin = true WHERE id = $1', [id('super@teste.local')])

  const negocioA = (await comoGravando<{ id: string }>(A, `SELECT public.criar_conta('Conta A', 'Escola A', 'escola-idiomas', 'Lençóis Paulista') AS id`)).rows[0].id
  const negocioB = (await comoGravando<{ id: string }>(B, `SELECT public.criar_conta('Conta B', 'Clínica B', 'odonto-estetica', 'Bauru') AS id`)).rows[0].id
  const contaDe = async (negocio: string) =>
    (await db.query<{ conta_id: string }>('SELECT conta_id FROM public.negocios WHERE id = $1', [negocio])).rows[0].conta_id
  const contaA = await contaDe(negocioA)
  const contaB = await contaDe(negocioB)

  // -------------------------------------------------------------------------
  // Sem login (anon)
  // -------------------------------------------------------------------------

  for (const tabela of ['perfis', 'contas', 'membros', 'negocios']) {
    await esperarErro('Sem login', `não lê ${tabela}`, anon, `SELECT * FROM public.${tabela}`)
  }
  await esperarErro('Sem login', 'não cria conta', anon, `SELECT public.criar_conta('X', 'Y')`)
  await esperarErro('Sem login', 'não chama eh_superadmin()', anon, 'SELECT public.eh_superadmin()')

  // -------------------------------------------------------------------------
  // Leitura entre contas
  // -------------------------------------------------------------------------

  await esperarLinhas('Leitura', 'A vê só o próprio negócio', A, 1, 'SELECT id FROM public.negocios')
  await esperarNada('Leitura', 'A não vê o negócio de B pelo id', A, 'SELECT id FROM public.negocios WHERE id = $1', [negocioB])
  await esperarLinhas('Leitura', 'A vê só a própria conta', A, 1, 'SELECT id FROM public.contas')
  await esperarNada('Leitura', 'A não vê a conta de B', A, 'SELECT id FROM public.contas WHERE id = $1', [contaB])
  await esperarLinhas('Leitura', 'A vê só os membros da própria conta', A, 1, 'SELECT usuario_id FROM public.membros')
  await esperarLinhas('Leitura', 'A vê só o próprio perfil', A, 1, 'SELECT id FROM public.perfis')
  await esperarLinhas('Leitura', 'B vê só o próprio negócio', B, 1, 'SELECT id FROM public.negocios')
  await esperarNada('Leitura', 'usuário sem conta não vê negócio nenhum', semConta, 'SELECT id FROM public.negocios')
  {
    const { rows } = await como<{ sim: boolean }>(A, 'SELECT public.acessa_negocio($1) AS sim', [negocioB])
    registrar('Leitura', 'acessa_negocio() nega o negócio de outra conta', rows[0].sim === false, String(rows[0].sim))
  }
  {
    const { rows } = await como<{ sim: boolean }>(A, 'SELECT public.acessa_negocio($1) AS sim', [negocioA])
    registrar('Leitura', 'acessa_negocio() libera o próprio negócio', rows[0].sim === true, String(rows[0].sim))
  }

  // -------------------------------------------------------------------------
  // Escrita entre contas
  // -------------------------------------------------------------------------

  await esperarNada('Escrita', 'A não altera o negócio de B', A, `UPDATE public.negocios SET nome = 'invadido' WHERE id = $1`, [negocioB])
  await esperarNada('Escrita', 'A não altera a conta de B', A, `UPDATE public.contas SET nome = 'invadido' WHERE id = $1`, [contaB])
  await esperarNada('Escrita', 'A não altera o perfil de B', A, `UPDATE public.perfis SET nome = 'invadido' WHERE id = $1`, [B.papel === 'authenticated' ? B.usuario : ''])
  await esperarErro('Escrita', 'A não apaga o negócio de B', A, 'DELETE FROM public.negocios WHERE id = $1', [negocioB])
  await esperarErro('Escrita', 'A não apaga a própria conta pelo painel', A, 'DELETE FROM public.contas WHERE id = $1', [contaA])
  await esperarErro('Escrita', 'A não move o próprio negócio para a conta de B', A, 'UPDATE public.negocios SET conta_id = $1 WHERE id = $2', [contaB, negocioA])
  await esperarErro('Escrita', 'A não cria negócio na conta de B (INSERT direto)', A, `INSERT INTO public.negocios (conta_id, nome) VALUES ($1, 'intruso')`, [contaB])
  await esperarErro('Escrita', 'A não cria negócio nem na própria conta (INSERT direto)', A, `INSERT INTO public.negocios (conta_id, nome) VALUES ($1, 'extra')`, [contaA])
  await esperarErro('Escrita', 'A não se coloca como membro da conta de B', A, 'INSERT INTO public.membros (conta_id, usuario_id) VALUES ($1, $2)', [contaB, A.papel === 'authenticated' ? A.usuario : ''])
  await esperarErro('Escrita', 'A não cria conta por INSERT direto', A, `INSERT INTO public.contas (nome) VALUES ('paralela')`)
  await esperarErro('Escrita', 'A não se promove a superadmin', A, 'UPDATE public.perfis SET eh_superadmin = true WHERE id = auth.uid()')
  await esperarErro('Escrita', 'A não cria uma segunda conta (MVP: 1 por usuário)', A, `SELECT public.criar_conta('Outra', 'Outro negócio')`)
  await esperarErro('Escrita', 'nicho fora do formato é recusado', semConta, `SELECT public.criar_conta('C', 'N', 'Nicho Inválido!')`)

  // O que o dono PODE fazer
  await esperarLinhas('Escrita', 'A altera o próprio negócio', A, 1, `UPDATE public.negocios SET nome = 'Escola A (novo nome)', modo_operacao = 'gerenciador' WHERE id = $1`, [negocioA])
  await esperarLinhas('Escrita', 'A altera o próprio perfil', A, 1, `UPDATE public.perfis SET nome = 'Novo nome' WHERE id = auth.uid()`)
  await esperarLinhas('Escrita', 'usuário sem conta consegue criar a sua', semConta, 1, `SELECT public.criar_conta('Conta C', 'Negócio C') AS id`)

  {
    const { rows } = await db.query<{ nome: string }>('SELECT nome FROM public.negocios WHERE id = $1', [negocioB])
    registrar('Escrita', 'o negócio de B continua intacto', rows[0].nome === 'Clínica B', rows[0].nome)
  }

  // -------------------------------------------------------------------------
  // Superadmin
  // -------------------------------------------------------------------------

  await esperarLinhas('Superadmin', 'lê os negócios de todas as contas', superadmin, 2, 'SELECT id FROM public.negocios')
  await esperarLinhas('Superadmin', 'lê todas as contas', superadmin, 2, 'SELECT id FROM public.contas')
  await esperarNada('Superadmin', 'não altera negócio de cliente pelo painel', superadmin, `UPDATE public.negocios SET nome = 'x' WHERE id = $1`, [negocioA])

  // -------------------------------------------------------------------------
  // Etapa 2: perguntas da anamnese (base global)
  // -------------------------------------------------------------------------

  const pergunta = async (chave: string) =>
    (await db.query<{ id: string }>('SELECT id FROM public.anamnese_perguntas WHERE chave = $1', [chave])).rows[0].id
  const pQuemE = await pergunta('quem_e_voce')
  const pPerfis = await pergunta('perfis_publico')
  const pModo = await pergunta('modo_operacao')
  const pDono = await pergunta('quem_aparece') // bloco "perfil do dono", desativado

  await esperarErro('Perguntas', 'sem login não lê as perguntas', anon, 'SELECT id FROM public.anamnese_perguntas')
  {
    const { rows } = await como<{ total: number }>(A, 'SELECT count(*)::int AS total FROM public.anamnese_perguntas WHERE ativa')
    registrar('Perguntas', 'empresário lê as perguntas', rows[0].total > 30, `${rows[0].total} perguntas`)
  }
  await esperarNada('Perguntas', 'empresário não edita pergunta', A, `UPDATE public.anamnese_perguntas SET texto = 'x' WHERE id = $1`, [pQuemE])
  await esperarErro('Perguntas', 'empresário não cria pergunta', A, `INSERT INTO public.anamnese_perguntas (bloco_id, chave, ordem, texto, tipo) SELECT bloco_id, 'intrusa', 99, 'x', 'texto_curto' FROM public.anamnese_perguntas WHERE id = $1`, [pQuemE])
  await esperarNada('Perguntas', 'empresário não edita bloco', A, `UPDATE public.anamnese_blocos SET titulo = 'x'`)
  await esperarErro('Perguntas', 'ninguém apaga pergunta pelo painel', superadmin, 'DELETE FROM public.anamnese_perguntas WHERE id = $1', [pQuemE])
  await esperarErro('Perguntas', 'ninguém muda a versão da pergunta na mão', superadmin, 'UPDATE public.anamnese_perguntas SET versao = 99 WHERE id = $1', [pQuemE])

  // O superadmin muda o texto: a versão sobe sozinha
  await comoGravando(superadmin, `UPDATE public.anamnese_perguntas SET texto = 'Quem é você? Conte a sua história.' WHERE id = $1`, [pQuemE])
  {
    const { rows } = await db.query<{ versao: number }>('SELECT versao FROM public.anamnese_perguntas WHERE id = $1', [pQuemE])
    registrar('Perguntas', 'superadmin edita o texto e a versão sobe', rows[0].versao === 2, `versão ${rows[0].versao}`)
  }
  await comoGravando(superadmin, `UPDATE public.anamnese_perguntas SET ajuda = 'Só a ajuda mudou.' WHERE id = $1`, [pQuemE])
  {
    const { rows } = await db.query<{ versao: number }>('SELECT versao FROM public.anamnese_perguntas WHERE id = $1', [pQuemE])
    registrar('Perguntas', 'mudar só a ajuda não sobe a versão', rows[0].versao === 2, `versão ${rows[0].versao}`)
  }
  // Pergunta só de um nicho (criada pelo superadmin)
  const pOdonto = (
    await comoGravando<{ id: string }>(
      superadmin,
      `INSERT INTO public.anamnese_perguntas (bloco_id, chave, ordem, texto, tipo, nicho)
       SELECT bloco_id, 'teste_so_odonto', 99, 'Pergunta só de odonto', 'texto_curto', 'odonto-estetica'
       FROM public.anamnese_perguntas WHERE id = $1 RETURNING id`,
      [pQuemE],
    )
  ).rows[0].id
  registrar('Perguntas', 'superadmin cria pergunta de um nicho só', Boolean(pOdonto))

  // -------------------------------------------------------------------------
  // Etapa 2: respostas
  // -------------------------------------------------------------------------

  const salvar = `SELECT public.salvar_resposta($1, $2, $3::jsonb)`
  await comoGravando(A, salvar, [negocioA, pQuemE, JSON.stringify('Escola desde 2012.')])
  await comoGravando(A, salvar, [negocioA, pPerfis, JSON.stringify([{ nome: 'Profissional liberal', consciencia: 'sente' }])])
  {
    const { rows } = await db.query<{ versao_pergunta: number; atualizado_por: string }>(
      'SELECT versao_pergunta, atualizado_por FROM public.anamnese_respostas WHERE negocio_id = $1 AND pergunta_id = $2',
      [negocioA, pQuemE],
    )
    registrar('Respostas', 'A responde no próprio negócio', rows.length === 1)
    registrar('Respostas', 'a resposta guarda a versão da pergunta', rows[0]?.versao_pergunta === 2, `versão ${rows[0]?.versao_pergunta}`)
    registrar('Respostas', 'a resposta guarda quem respondeu', rows[0]?.atualizado_por === (A.papel === 'authenticated' ? A.usuario : ''))
  }
  await esperarErro('Respostas', 'sem login não responde', anon, salvar, [negocioA, pQuemE, '"x"'])
  await esperarErro('Respostas', 'A não responde no negócio de B', A, salvar, [negocioB, pQuemE, '"invasão"'])
  await esperarErro('Respostas', 'A não grava resposta por INSERT direto', A, 'INSERT INTO public.anamnese_respostas (negocio_id, pergunta_id, valor) VALUES ($1, $2, $3::jsonb)', [negocioA, pModo, '"x"'])
  await esperarErro('Respostas', 'A não altera resposta por UPDATE direto', A, `UPDATE public.anamnese_respostas SET valor = '"x"' WHERE negocio_id = $1`, [negocioA])
  await esperarErro('Respostas', 'pergunta de campo do negócio não vai para o rascunho', A, salvar, [negocioA, pModo, '"gerenciador"'])
  await esperarErro('Respostas', 'pergunta de bloco desativado é recusada', A, salvar, [negocioA, pDono, '"eu"'])
  await esperarErro('Respostas', 'pergunta de outro nicho é recusada', A, salvar, [negocioA, pOdonto, '"x"'])
  await esperarLinhas('Respostas', 'pergunta do próprio nicho é aceita', B, 1, salvar, [negocioB, pOdonto, '"ok"'])
  await esperarNada('Respostas', 'B não lê as respostas de A', B, 'SELECT * FROM public.anamnese_respostas WHERE negocio_id = $1', [negocioA])
  await esperarLinhas('Respostas', 'A lê as próprias respostas', A, 2, 'SELECT * FROM public.anamnese_respostas WHERE negocio_id = $1', [negocioA])
  await esperarLinhas('Respostas', 'superadmin lê as respostas', superadmin, 2, 'SELECT * FROM public.anamnese_respostas WHERE negocio_id = $1', [negocioA])
  {
    const resultado = await db.transaction(async (tx) => {
      await tx.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: A.papel === 'authenticated' ? A.usuario : '' })])
      await tx.exec('SET LOCAL ROLE authenticated')
      await tx.query(salvar, [negocioA, pQuemE, '""'])
      const { rows } = await tx.query('SELECT 1 FROM public.anamnese_respostas WHERE negocio_id = $1 AND pergunta_id = $2', [negocioA, pQuemE])
      await tx.rollback()
      return rows.length
    })
    registrar('Respostas', 'resposta vazia apaga o rascunho', resultado === 0, `${resultado} linha(s)`)
  }

  // -------------------------------------------------------------------------
  // Etapa 2: serviços
  // -------------------------------------------------------------------------

  const servicoA = (
    await comoGravando<{ id: string }>(A, `INSERT INTO public.servicos (negocio_id, nome) VALUES ($1, '2x por semana') RETURNING id`, [negocioA])
  ).rows[0].id
  await comoGravando(B, `INSERT INTO public.servicos (negocio_id, nome, profissao, conselho) VALUES ($1, 'Clareamento', 'Dentista', 'CRO')`, [negocioB])
  registrar('Serviços', 'A cadastra serviço no próprio negócio', Boolean(servicoA))
  await esperarErro('Serviços', 'A não cadastra serviço no negócio de B', A, `INSERT INTO public.servicos (negocio_id, nome) VALUES ($1, 'intruso')`, [negocioB])
  await esperarNada('Serviços', 'B não vê os serviços de A', B, 'SELECT id FROM public.servicos WHERE negocio_id = $1', [negocioA])
  await esperarNada('Serviços', 'B não altera serviço de A', B, `UPDATE public.servicos SET nome = 'x' WHERE id = $1`, [servicoA])
  await esperarNada('Serviços', 'B não apaga serviço de A', B, 'DELETE FROM public.servicos WHERE id = $1', [servicoA])
  await esperarErro('Serviços', 'A não move serviço para o negócio de B', A, 'UPDATE public.servicos SET negocio_id = $1 WHERE id = $2', [negocioB, servicoA])
  await esperarLinhas('Serviços', 'A altera o próprio serviço', A, 1, `UPDATE public.servicos SET descricao = 'Seg e qua, 18h' WHERE id = $1`, [servicoA])

  // -------------------------------------------------------------------------
  // Etapa 2: mapa com versões
  // -------------------------------------------------------------------------

  const publicar = 'SELECT public.publicar_mapa($1, $2) AS versao'
  const v1 = (await comoGravando<{ versao: number }>(A, publicar, [negocioA, 'Primeira versão'])).rows[0].versao
  const v2 = (await comoGravando<{ versao: number }>(A, publicar, [negocioA, null])).rows[0].versao
  registrar('Mapa', 'A publica a versão 1 e depois a 2', v1 === 1 && v2 === 2, `versões ${v1} e ${v2}`)
  await esperarErro('Mapa', 'A não publica o mapa de B', A, publicar, [negocioB, null])
  await esperarErro('Mapa', 'sem login não publica', anon, publicar, [negocioA, null])
  await esperarNada('Mapa', 'B não lê os mapas de A', B, 'SELECT id FROM public.mapas WHERE negocio_id = $1', [negocioA])
  await esperarLinhas('Mapa', 'superadmin lê os mapas de A', superadmin, 2, 'SELECT id FROM public.mapas WHERE negocio_id = $1', [negocioA])
  await esperarErro('Mapa', 'A não altera uma versão publicada', A, `UPDATE public.mapas SET conteudo = '{}' WHERE negocio_id = $1`, [negocioA])
  await esperarErro('Mapa', 'A não apaga uma versão publicada', A, 'DELETE FROM public.mapas WHERE negocio_id = $1', [negocioA])
  await esperarErro('Mapa', 'A não cria versão por INSERT direto', A, `INSERT INTO public.mapas (negocio_id, versao, conteudo) VALUES ($1, 9, '{}')`, [negocioA])
  {
    const { rows } = await db.query<{ conteudo: { negocio: { nome: string }; blocos: { chave: string; perguntas: { chave: string; valor: unknown }[] }[]; servicos: { nome: string }[] } }>(
      'SELECT conteudo FROM public.mapas WHERE negocio_id = $1 AND versao = 1',
      [negocioA],
    )
    const conteudo = rows[0].conteudo
    const perguntas = conteudo.blocos.flatMap((b) => b.perguntas)
    const valor = (chave: string) => perguntas.find((p) => p.chave === chave)?.valor
    registrar('Mapa', 'o mapa traz a resposta do rascunho', valor('quem_e_voce') === 'Escola desde 2012.')
    registrar('Mapa', 'o mapa traz o modo de operação do cadastro do negócio', valor('modo_operacao') === 'organico_turbinar', String(valor('modo_operacao')))
    registrar('Mapa', 'o mapa traz os serviços', conteudo.servicos.length === 1 && conteudo.servicos[0].nome === '2x por semana', `${conteudo.servicos.length} serviço(s)`)
    registrar('Mapa', 'pergunta sem resposta entra como lacuna (nula)', perguntas.some((p) => p.chave === 'dores' && p.valor === null))
    registrar('Mapa', 'bloco desativado fica fora', !conteudo.blocos.some((b) => b.chave === 'perfil_dono'))
    registrar('Mapa', 'pergunta de outro nicho fica fora', !perguntas.some((p) => p.chave === 'teste_so_odonto'))
  }

  // -------------------------------------------------------------------------
  // Etapa 3: referências
  // -------------------------------------------------------------------------

  const criarRef = `INSERT INTO public.referencias (negocio_id, link, plataforma, nicho_origem, ficha)
    VALUES ($1, $2, 'instagram', 'culinária', '{"ideia_central":"erro comum + correção em 3 passos"}') RETURNING id`
  const refA = (await comoGravando<{ id: string }>(A, criarRef, [negocioA, 'https://www.instagram.com/reel/abc'])).rows[0].id
  const refB = (await comoGravando<{ id: string }>(B, criarRef, [negocioB, 'https://www.instagram.com/reel/xyz'])).rows[0].id
  registrar('Referências', 'A e B cadastram as próprias referências', Boolean(refA && refB))
  await esperarNada('Referências', 'B não lê as referências de A', B, 'SELECT id FROM public.referencias WHERE id = $1', [refA])
  await esperarErro('Referências', 'B não cria referência no negócio de A', B, criarRef, [negocioA, 'https://x.com/1'])
  await esperarNada('Referências', 'B não altera referência de A', B, `UPDATE public.referencias SET observacao = 'x' WHERE id = $1`, [refA])
  await esperarNada('Referências', 'B não apaga referência de A', B, 'DELETE FROM public.referencias WHERE id = $1', [refA])
  await esperarErro('Referências', 'A não move a referência para o negócio de B', A, 'UPDATE public.referencias SET negocio_id = $2 WHERE id = $1', [refA, negocioB])
  await esperarErro('Referências', 'link precisa ser http(s)', A, criarRef, [negocioA, 'javascript:alert(1)'])
  await esperarLinhas('Referências', 'A edita a própria referência', A, 1, `UPDATE public.referencias SET observacao = 'boa' WHERE id = $1`, [refA])
  await esperarLinhas('Referências', 'superadmin lê as referências de A', superadmin, 1, 'SELECT id FROM public.referencias WHERE id = $1', [refA])
  await esperarNada('Referências', 'sem login não lê referências', anon, 'SELECT id FROM public.referencias')

  // -------------------------------------------------------------------------
  // Etapa 3: gerações, criativos e custo
  // -------------------------------------------------------------------------

  const iniciar = 'SELECT public.iniciar_geracao($1, $2, $3::jsonb) AS id'
  await esperarErro('Gerações', 'B não inicia geração sem mapa publicado', B, iniciar, [negocioB, 'ciclo', '{}'])
  await esperarErro('Gerações', 'A não inicia geração no negócio de B', A, iniciar, [negocioB, 'ciclo', '{}'])
  await esperarErro('Gerações', 'sem login não inicia geração', anon, iniciar, [negocioA, 'ciclo', '{}'])
  await esperarErro('Gerações', 'tipo inválido é recusado', A, iniciar, [negocioA, 'tudo', '{}'])
  await esperarErro('Gerações', 'pedido pontual vazio é recusado', A, iniciar, [negocioA, 'pontual', '{"texto":"  "}'])
  await esperarErro('Gerações', 'A não usa referência de B', A, iniciar, [negocioA, 'ciclo', JSON.stringify({ referencias: [refB] })])
  await esperarErro('Gerações', 'referência com id inválido é recusada', A, iniciar, [negocioA, 'ciclo', '{"referencias":["nao-e-uuid"]}'])
  await esperarErro('Gerações', 'A não cria geração por INSERT direto', A,
    `INSERT INTO public.geracoes (negocio_id, mapa_id, mapa_versao, tipo, modo_operacao) SELECT $1, id, versao, 'ciclo', 'organico' FROM public.mapas WHERE negocio_id = $1 LIMIT 1`, [negocioA])

  const geracaoA = (await comoGravando<{ id: string }>(A, iniciar, [negocioA, 'ciclo', JSON.stringify({ referencias: [refA] })])).rows[0].id
  {
    const { rows } = await db.query<{ mapa_versao: number; situacao: string; criado_por: string }>('SELECT mapa_versao, situacao, criado_por FROM public.geracoes WHERE id = $1', [geracaoA])
    registrar('Gerações', 'a geração usa a versão mais recente do mapa', rows[0]?.mapa_versao === 2, `versão ${rows[0]?.mapa_versao}`)
    registrar('Gerações', 'a geração nasce "processando" e com o autor', rows[0]?.situacao === 'processando' && rows[0]?.criado_por === A.usuario)
  }
  await esperarErro('Gerações', 'uma geração por vez no mesmo negócio', A, iniciar, [negocioA, 'fura_filas', '{}'])
  await esperarNada('Gerações', 'B não lê as gerações de A', B, 'SELECT id FROM public.geracoes WHERE id = $1', [geracaoA])
  await esperarErro('Gerações', 'A não marca a própria geração como concluída', A, `UPDATE public.geracoes SET situacao = 'concluida' WHERE id = $1`, [geracaoA])

  // A API (service_role; aqui, o dono do banco) conclui a geração e grava os criativos e o custo
  await db.query(`UPDATE public.geracoes SET situacao = 'concluida', concluido_em = now(), custo_estimado_usd = 0.12 WHERE id = $1`, [geracaoA])
  const criativoA = (await db.query<{ id: string }>(
    `INSERT INTO public.criativos (geracao_id, negocio_id, ordem, nivel, formato, perfil, angulo, conteudo)
     VALUES ($1, $2, 1, 'C1', 'por que', 'profissional', 'memória de nomes', '{"headline":"x"}') RETURNING id`,
    [geracaoA, negocioA],
  )).rows[0].id
  await db.query(`INSERT INTO public.uso_ia (negocio_id, geracao_id, servico, modelo, custo_estimado_usd) VALUES ($1, $2, 'geracao', 'claude-opus-5-5', 0.12)`, [negocioA, geracaoA])

  await esperarLinhas('Criativos', 'A lê os próprios criativos', A, 1, 'SELECT id FROM public.criativos WHERE negocio_id = $1', [negocioA])
  await esperarNada('Criativos', 'B não lê os criativos de A', B, 'SELECT id FROM public.criativos WHERE id = $1', [criativoA])
  await esperarLinhas('Criativos', 'A aprova o próprio criativo', A, 1, `UPDATE public.criativos SET situacao = 'aprovado' WHERE id = $1`, [criativoA])
  await esperarErro('Criativos', 'situação inválida é recusada', A, `UPDATE public.criativos SET situacao = 'viral' WHERE id = $1`, [criativoA])
  await esperarErro('Criativos', 'A não reescreve o conteúdo do criativo', A, `UPDATE public.criativos SET conteudo = '{}' WHERE id = $1`, [criativoA])
  await esperarErro('Criativos', 'A não apaga criativo', A, 'DELETE FROM public.criativos WHERE id = $1', [criativoA])
  await esperarErro('Criativos', 'A não cria criativo por INSERT direto', A,
    `INSERT INTO public.criativos (geracao_id, negocio_id, ordem, nivel, formato, perfil, angulo, conteudo) VALUES ($1, $2, 9, 'C1', 'x', 'x', 'x', '{}')`, [geracaoA, negocioA])
  await esperarNada('Criativos', 'B não aprova criativo de A', B, `UPDATE public.criativos SET situacao = 'aprovado' WHERE id = $1`, [criativoA])

  await esperarNada('Custo', 'A não vê o custo de IA (só o superadmin)', A, 'SELECT id FROM public.uso_ia')
  await esperarLinhas('Custo', 'superadmin vê o custo de IA', superadmin, 1, 'SELECT id FROM public.uso_ia WHERE negocio_id = $1', [negocioA])
  await esperarErro('Custo', 'A não grava custo', A, `INSERT INTO public.uso_ia (negocio_id, servico, modelo) VALUES ($1, 'x', 'x')`, [negocioA])

  // Depois de concluída, A pode iniciar outra; uma geração presa há mais de 15 min é dada como falha
  const geracaoA2 = (await comoGravando<{ id: string }>(A, iniciar, [negocioA, 'fura_filas', '{}'])).rows[0].id
  await db.query(`UPDATE public.geracoes SET criado_em = now() - interval '20 minutes' WHERE id = $1`, [geracaoA2])
  await esperarLinhas('Gerações', 'geração presa há 15 min não bloqueia a próxima', A, 1, iniciar, [negocioA, 'pontual', '{"texto":"objeção de preço"}'])

  // Limite diário: 20 por negócio
  await db.query(`UPDATE public.geracoes SET situacao = 'concluida' WHERE negocio_id = $1`, [negocioA])
  await db.query(
    `INSERT INTO public.geracoes (negocio_id, mapa_id, mapa_versao, tipo, modo_operacao, situacao)
     SELECT $1, m.id, m.versao, 'ciclo', 'organico', 'concluida' FROM public.mapas m, generate_series(1, 18)
     WHERE m.negocio_id = $1 AND m.versao = 2`,
    [negocioA],
  )
  await esperarErro('Gerações', 'no máximo 20 gerações por dia', A, iniciar, [negocioA, 'ciclo', '{}'])
  await db.query(`DELETE FROM public.geracoes WHERE negocio_id = $1 AND id NOT IN ($2, $3)`, [negocioA, geracaoA, geracaoA2])

  // -------------------------------------------------------------------------
  // Dados de teste da Awake (testes/anamnese-awake.json): as chaves e os tipos batem com as
  // perguntas? Grava tudo pelo mesmo caminho do painel e publica o mapa
  // -------------------------------------------------------------------------

  {
    const dados = JSON.parse(await readFile(path.join(RAIZ_PROJETO, 'testes', 'anamnese-awake.json'), 'utf8')) as {
      negocio: Record<string, string>
      servicos: Record<string, string>[]
      respostas: Record<string, unknown>
    }
    const idAwake = (await db.query<{ id: string }>(`INSERT INTO auth.users (email) VALUES ('awake@teste.local') RETURNING id`)).rows[0].id
    const awake: Quem = { papel: 'authenticated', usuario: idAwake }
    const negocioAwake = (await comoGravando<{ id: string }>(awake, `SELECT public.criar_conta($1, $1) AS id`, [dados.negocio.nome])).rows[0].id
    await comoGravando(awake, 'UPDATE public.negocios SET nicho = $2, cidade = $3, modo_operacao = $4 WHERE id = $1', [
      negocioAwake,
      dados.negocio.nicho,
      dados.negocio.cidade,
      dados.negocio.modo_operacao,
    ])
    for (const [ordem, s] of dados.servicos.entries()) {
      await comoGravando(awake, 'INSERT INTO public.servicos (negocio_id, nome, descricao, ordem) VALUES ($1, $2, $3, $4)', [negocioAwake, s.nome, s.descricao ?? null, ordem])
    }
    const falhasResposta: string[] = []
    for (const [chave, valor] of Object.entries(dados.respostas)) {
      try {
        await comoGravando(awake, `SELECT public.salvar_resposta($1, (SELECT id FROM public.anamnese_perguntas WHERE chave = $2), $3::jsonb)`, [
          negocioAwake,
          chave,
          JSON.stringify(valor),
        ])
      } catch (err) {
        falhasResposta.push(`${chave}: ${(err as Error).message}`)
      }
    }
    registrar('Dados da Awake', 'todas as respostas do arquivo são aceitas', falhasResposta.length === 0, falhasResposta.join(' | ') || `${Object.keys(dados.respostas).length} respostas`)

    await comoGravando(awake, 'SELECT public.publicar_mapa($1, $2)', [negocioAwake, 'teste'])
    const { rows } = await db.query<{ conteudo: { blocos: { titulo: string; perguntas: { chave: string; obrigatoria: boolean; valor: unknown }[] }[] } }>(
      'SELECT conteudo FROM public.mapas WHERE negocio_id = $1',
      [negocioAwake],
    )
    const todas = rows[0].conteudo.blocos.flatMap((b) => b.perguntas)
    const vazia = (v: unknown) => v === null || v === '' || (Array.isArray(v) && v.length === 0)
    const obrigatoriasVazias = todas.filter((p) => p.obrigatoria && vazia(p.valor)).map((p) => p.chave)
    const opcionaisVazias = todas.filter((p) => !p.obrigatoria && vazia(p.valor)).map((p) => p.chave)
    registrar('Dados da Awake', 'o mapa da Awake não tem lacuna obrigatória', obrigatoriasVazias.length === 0, obrigatoriasVazias.join(', ') || `lacunas opcionais: ${opcionaisVazias.join(', ')}`)
  }

  // -------------------------------------------------------------------------
  // Relatório
  // -------------------------------------------------------------------------

  await db.close()

  let grupoAtual = ''
  for (const r of resultados) {
    if (r.grupo !== grupoAtual) {
      grupoAtual = r.grupo
      console.log(`\n${r.grupo}`)
    }
    console.log(`  ${r.ok ? 'ok   ' : 'FALHA'} ${r.descricao}${r.detalhe ? `  (${r.detalhe})` : ''}`)
  }
  const falhas = resultados.filter((r) => !r.ok).length
  console.log(`\n${resultados.length - falhas} de ${resultados.length} verificações passaram.`)
  if (falhas > 0) process.exit(1)
}

main().catch((err) => {
  console.error(`\nFalhou: ${(err as Error).message}`)
  process.exit(1)
})
