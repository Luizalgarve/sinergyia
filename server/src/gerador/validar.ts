// Checagem automática dos criativos, feita em código (sem IA): composição da grade, diversidade,
// repetição, teste da bolha, promessas cansadas e conformidade por nicho. Não reescreve nada:
// devolve alertas que o cartão mostra com o trecho e a regra (especificação, seção 6).
import type { Composicao } from './composicao.js'
import type { Criativo, Grade } from './esquema.js'
import { promessasCansadas, type ConteudoMapa, type ServicoMapa } from './mapa.js'

export type Gravidade = 'bloqueio' | 'aviso' | 'info'

export interface Alerta {
  codigo: string
  regra: string
  trecho: string
  gravidade: Gravidade
}

export interface ResultadoValidacao {
  geracao: Alerta[]
  porCriativo: Alerta[][]
}

/** Minúsculas, sem acento e sem pontuação: para comparar textos. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9%$ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const PALAVRAS_VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'a', 'o', 'as', 'os', 'e', 'em', 'no', 'na', 'que', 'um', 'uma', 'para', 'por', 'com', 'se', 'ao', 'sem'])

function palavras(texto: string): Set<string> {
  return new Set(normalizar(texto).split(' ').filter((p) => p.length > 2 && !PALAVRAS_VAZIAS.has(p)))
}

/** Semelhança de Jaccard entre as palavras de dois textos (0 a 1). */
export function semelhanca(a: string, b: string): number {
  const pa = palavras(a)
  const pb = palavras(b)
  if (pa.size === 0 || pb.size === 0) return 0
  let comum = 0
  for (const p of pa) if (pb.has(p)) comum++
  return comum / (pa.size + pb.size - comum)
}

const mesmoEixo = (a: string, b: string) => normalizar(a) === normalizar(b) || semelhanca(a, b) >= 0.6

/** Todo o texto que vai ao público (onde as regras de publicidade se aplicam). */
export function textoPublico(c: Criativo): string {
  return [
    ...c.headlines,
    c.lettering,
    ...c.roteiro.flatMap((cena) => [cena.fala, cena.texto_tela, cena.imagem]),
    c.layout_estatico,
    c.legenda,
    c.chamada_para_acao,
  ]
    .filter(Boolean)
    .join('\n')
}

function trechoAoRedor(texto: string, inicio: number, tamanho: number): string {
  const de = Math.max(0, inicio - 40)
  const ate = Math.min(texto.length, inicio + tamanho + 40)
  return `${de > 0 ? '…' : ''}${texto.slice(de, ate).replace(/\s+/g, ' ').trim()}${ate < texto.length ? '…' : ''}`
}

interface RegraTexto {
  codigo: string
  regra: string
  padrao: RegExp
  gravidade: Gravidade
}

// Valem para todo nicho (M-CONF)
const REGRAS_GERAIS: RegraTexto[] = [
  { codigo: 'M-CONF-04', regra: 'Sem resultado ou prazo garantido', padrao: /\b(garantid[oa]s?|garantimos|100% (eficaz|garantido))\b/i, gravidade: 'bloqueio' },
  { codigo: 'M-CONF-04', regra: 'Sem promessa de prazo fechado ("fluente em X meses")', padrao: /\bfluente em (\d+|um|uma|dois|tr[eê]s|seis) (dias?|semanas?|meses?)\b/i, gravidade: 'bloqueio' },
  { codigo: 'M-CONF-01', regra: 'Preço "de/por" só se o valor "de" for real e praticado', padrao: /\bde\s*R\$\s*[\d.,]+\s*(por|para)\s*(apenas\s*)?R\$/i, gravidade: 'bloqueio' },
  { codigo: 'M-CONF-01', regra: 'Superlativo só com prova', padrao: /\b(o|a|os|as) melhor(es)? (escola|cl[ií]nica|curso|profissional|m[eé]todo)\b/i, gravidade: 'aviso' },
]

// Dentista ou biomédico envolvido (N-OE-PROIB e N-OE-MIX): a regra mais restritiva
const REGRAS_SAUDE_RESTRITA: RegraTexto[] = [
  { codigo: 'N-OE-PROIB', regra: 'Dentista e biomédico: sem preço nem forma de pagamento no anúncio (CEO art. 44, I; CEB art. 11, l)', padrao: /(R\$\s*\d|\bpre[cç]os?\b|\bparcel|\b\d+\s*x\s*(de\s*)?R?\$?\s*\d|[àa] vista|\bboleto\b|\bcart[aã]o de cr[eé]dito\b)/i, gravidade: 'bloqueio' },
  { codigo: 'N-OE-PROIB', regra: 'Dentista e biomédico: sem desconto, promoção, oferta ou pacote promocional (CEO art. 44, XIV; CEB art. 11, par. único)', padrao: /\b(desconto|promo[cç](ao|ão|oes|ões)|promocional|oferta|black friday|\d+\s*% off|pacote promocional|condi[cç][aã]o especial)\b/i, gravidade: 'bloqueio' },
  { codigo: 'N-OE-PROIB', regra: 'Dentista: sem serviço gratuito (CEO art. 44, I e IX)', padrao: /\b(gr[aá]tis|gratuit[oa]s?|cortesia|sem custo)\b/i, gravidade: 'bloqueio' },
  { codigo: 'N-OE-PROIB', regra: 'Sem superlativos nem resultado garantido (CEB art. 11, b; CFO-196 art. 2º, § 1º)', padrao: /\b(o|a|os|as) melhor(es)?\b|\bmais eficiente\b|\b[uú]nic[oa]s? (capacitad|habilitad|especialista)|\bresultado garantido\b/i, gravidade: 'bloqueio' },
  { codigo: 'N-OE-PROIB', regra: 'Sem nome comercial de medicamento, produto ou equipamento (RDC 96/2008; CEB art. 11, f)', padrao: /\b(botox|dysport|xeomin|sculptra|radiesse|restylane|juv[eé]derm|ellans[eé]|profhilo)\b/i, gravidade: 'bloqueio' },
  { codigo: 'N-OE-IMG', regra: '"Antes e depois" só com TCLE, do profissional que executou e com as legendas obrigatórias (CFO-196; CEB art. 10)', padrao: /\bantes e depois\b/i, gravidade: 'aviso' },
  { codigo: 'N-OE-IMG', regra: 'Sem imagem do procedimento em andamento (CFO-196 art. 3º; CEB art. 11, g)', padrao: /\b(durante o procedimento|aplica[cç][aã]o ao vivo|passo a passo do procedimento)\b/i, gravidade: 'bloqueio' },
]

function aplicarRegras(texto: string, regras: RegraTexto[]): Alerta[] {
  const alertas: Alerta[] = []
  for (const r of regras) {
    const achado = r.padrao.exec(texto)
    if (achado) alertas.push({ codigo: r.codigo, regra: r.regra, trecho: trechoAoRedor(texto, achado.index, achado[0].length), gravidade: r.gravidade })
  }
  return alertas
}

const CONSELHOS_RESTRITOS = /\b(cfo|cro|cfbm|crbm|dentist|odont|biom[eé]dic)/i

function servicoRestrito(s: ServicoMapa): boolean {
  return CONSELHOS_RESTRITOS.test(`${s.conselho ?? ''} ${s.profissao ?? ''}`)
}

/**
 * Serviços do mapa que o criativo envolve. Se ele não cita nenhum, vale como institucional: todos
 * os serviços do negócio (regra mais restritiva, N-OE-MIX-02).
 */
function servicosDoCriativo(c: Criativo, mapa: ConteudoMapa): ServicoMapa[] {
  const citados = mapa.servicos.filter((s) => c.servicos.some((nome) => normalizar(nome) === normalizar(s.nome)))
  return citados.length > 0 ? citados : mapa.servicos
}

export function validarGrade(grade: Grade, composicao: Composicao, mapa: ConteudoMapa, historicoAngulos: string[]): ResultadoValidacao {
  const geracao: Alerta[] = []
  const porCriativo: Alerta[][] = grade.criativos.map(() => [])
  const criativos = grade.criativos

  // Composição (M-GRADE)
  if (criativos.length !== composicao.quantidade) {
    geracao.push({ codigo: 'M-GRADE', regra: `A grade pede ${composicao.quantidade} criativo(s)`, trecho: `vieram ${criativos.length}`, gravidade: 'aviso' })
  }
  if (composicao.vagas.length > 0) {
    for (const nivel of ['C1', 'C2', 'C3'] as const) {
      const pedido = composicao.vagas.filter((v) => v.nivel === nivel).length
      const veio = criativos.filter((c) => c.nivel === nivel).length
      if (pedido !== veio) geracao.push({ codigo: 'M-GRADE', regra: `A grade pede ${pedido} de ${nivel}`, trecho: `vieram ${veio}`, gravidade: 'aviso' })
    }
  }

  const cansadas = promessasCansadas(mapa)
  const nicho = mapa.negocio.nicho

  criativos.forEach((c, i) => {
    const alertas = porCriativo[i]
    const texto = textoPublico(c)

    // Diversidade (M-DIV-01): cada par muda pelo menos 2 eixos
    for (let j = 0; j < i; j++) {
      const outro = criativos[j]
      const eixos: [string, string][] = [
        [c.angulo, outro.angulo],
        [c.formato, outro.formato],
        [c.perfil, outro.perfil],
        [c.eixos.emocao, outro.eixos.emocao],
        [c.eixos.linguagem_visual, outro.eixos.linguagem_visual],
      ]
      const diferentes = eixos.filter(([a, b]) => !mesmoEixo(a, b)).length
      if (diferentes < 2) {
        alertas.push({ codigo: 'M-DIV-01', regra: 'Conceito parecido demais com outro criativo da grade (muda menos de 2 eixos)', trecho: `igual ao criativo ${j + 1} em ${5 - diferentes} de 5 eixos`, gravidade: 'aviso' })
      }
      if (mesmoEixo(c.angulo, outro.angulo)) {
        alertas.push({ codigo: 'M-DIV-01', regra: 'Mesmo ângulo de outro criativo da grade', trecho: `"${c.angulo}" × criativo ${j + 1}: "${outro.angulo}"`, gravidade: 'aviso' })
      }
    }

    // Repetição de ciclos anteriores (M-DIV-03)
    const repetido = historicoAngulos.find((a) => mesmoEixo(a, c.angulo))
    if (repetido) alertas.push({ codigo: 'M-DIV-03', regra: 'Ângulo já usado nos últimos ciclos', trecho: `"${c.angulo}" ≈ "${repetido}"`, gravidade: 'aviso' })

    // Teste da bolha (M-C1-03a), decisivo no C1
    if (c.nivel === 'C1') {
      const b = c.teste_da_bolha
      const falhas = [
        b.outro_poderia_postar && 'um concorrente poderia postar',
        b.tema_e_o_produto && 'o tema é o produto',
        !b.salvaria_ou_compartilharia && 'a pessoa não salvaria nem compartilharia',
      ].filter(Boolean)
      if (falhas.length > 0) alertas.push({ codigo: 'M-C1-03a', regra: 'C1 reprovado no teste da bolha', trecho: falhas.join('; '), gravidade: 'bloqueio' })
    }

    // Promessas cansadas do mapa no gancho
    const gancho = normalizar([...c.headlines, c.lettering].join(' '))
    for (const frase of cansadas) {
      if (gancho.includes(normalizar(frase))) {
        alertas.push({ codigo: 'N-SAT', regra: 'Gancho com promessa cansada do mapa', trecho: frase, gravidade: 'aviso' })
      }
    }

    // Conformidade geral e do nicho
    alertas.push(...aplicarRegras(texto, REGRAS_GERAIS))
    if (nicho === 'odonto-estetica') {
      const servicos = servicosDoCriativo(c, mapa)
      const restrito = servicos.length === 0 || servicos.some(servicoRestrito)
      if (restrito) {
        alertas.push(...aplicarRegras(texto, REGRAS_SAUDE_RESTRITA))
        alertas.push({ codigo: 'N-OE-ID', regra: 'Incluir nome e número de inscrição do profissional e, na clínica, do responsável técnico (CEO art. 43; CEB art. 9º)', trecho: servicos.map((s) => s.nome).join(', ') || 'institucional', gravidade: 'info' })
      }
    }

    // O que depende de conferência humana
    if (c.fontes_a_conferir.length > 0) {
      alertas.push({ codigo: 'M-PRV', regra: 'Conferir as fontes antes de publicar', trecho: c.fontes_a_conferir.map((f) => f.afirmacao).join(' | ').slice(0, 300), gravidade: 'aviso' })
    }
    if (c.lacunas.length > 0) {
      alertas.push({ codigo: 'M-PRV', regra: 'Preencher os dados reais marcados antes de produzir', trecho: c.lacunas.join(' | ').slice(0, 300), gravidade: 'info' })
    }
  })

  return { geracao, porCriativo }
}
