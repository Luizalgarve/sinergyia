// O mapa publicado (retrato JSON de publicar_mapa) e o que o gerador tira dele.

export interface PerguntaMapa {
  chave: string
  texto: string
  tipo: string
  obrigatoria: boolean
  valor: unknown
}

export interface ServicoMapa {
  id: string
  nome: string
  descricao: string | null
  profissao: string | null
  conselho: string | null
  responsavel_tecnico: string | null
  registro: string | null
}

export interface ConteudoMapa {
  negocio: { nome: string; nicho: string; cidade: string | null; modo_operacao: string }
  blocos: { chave: string; titulo: string; perguntas: PerguntaMapa[] }[]
  servicos: ServicoMapa[]
}

export function vazio(valor: unknown): boolean {
  if (valor === null || valor === undefined) return true
  if (typeof valor === 'string') return valor.trim() === ''
  if (Array.isArray(valor)) return valor.length === 0
  if (typeof valor === 'object') return Object.keys(valor as object).length === 0
  return false
}

export function valorDa(mapa: ConteudoMapa, chave: string): unknown {
  for (const bloco of mapa.blocos) for (const p of bloco.perguntas) if (p.chave === chave) return p.valor
  return undefined
}

/** Resposta em texto legível: listas de registros viram itens "campo: valor" (sem campos vazios). */
function valorEmTexto(valor: unknown): string {
  if (typeof valor === 'string') return valor
  if (typeof valor === 'boolean') return valor ? 'sim' : 'não'
  if (Array.isArray(valor)) {
    return valor
      .map((item) => {
        if (item && typeof item === 'object') {
          const campos = Object.entries(item as Record<string, unknown>)
            .filter(([, v]) => !vazio(v))
            .map(([k, v]) => `${k}: ${typeof v === 'boolean' ? (v ? 'sim' : 'não') : String(v)}`)
          return `• ${campos.join(' · ')}`
        }
        return `• ${String(item)}`
      })
      .join('\n')
  }
  return JSON.stringify(valor)
}

/** O mapa em texto, bloco por bloco, sem as perguntas vazias (que vão para a lista de lacunas). */
export function mapaEmTexto(mapa: ConteudoMapa): { texto: string; lacunas: string[] } {
  const linhas: string[] = []
  const lacunas: string[] = []
  for (const bloco of mapa.blocos) {
    const respondidas = bloco.perguntas.filter((p) => !vazio(p.valor) && p.tipo !== 'servicos')
    for (const p of bloco.perguntas) if (vazio(p.valor)) lacunas.push(`${p.texto}${p.obrigatoria ? ' (obrigatória)' : ''}`)
    if (respondidas.length === 0) continue
    linhas.push(`## ${bloco.titulo}`)
    for (const p of respondidas) {
      linhas.push(`- **${p.texto}** [${p.chave}]\n  ${valorEmTexto(p.valor).replace(/\n/g, '\n  ')}`)
    }
    linhas.push('')
  }
  linhas.push('## Serviços (quem executa cada um define a regra de publicidade)')
  for (const s of mapa.servicos) {
    const quem = [s.profissao, s.conselho, s.responsavel_tecnico && `RT: ${s.responsavel_tecnico}`, s.registro]
      .filter(Boolean)
      .join(' · ')
    linhas.push(`- **${s.nome}**${s.descricao ? `: ${s.descricao}` : ''}${quem ? ` (${quem})` : ''}`)
  }
  return { texto: linhas.join('\n'), lacunas }
}

/** Frases entre aspas na resposta de "promessas cansadas" do mapa: o validador procura por elas. */
export function promessasCansadas(mapa: ConteudoMapa): string[] {
  const valor = valorDa(mapa, 'promessas_cansadas')
  if (typeof valor !== 'string') return []
  const frases = [...valor.matchAll(/["“]([^"”]{4,80})["”]/g)].map((m) => m[1].trim())
  return [...new Set(frases)]
}

/** Nomes dos perfis de público do mapa (pergunta do tipo lista). */
export function perfisDoMapa(mapa: ConteudoMapa): string[] {
  const valor = valorDa(mapa, 'perfis_publico')
  if (!Array.isArray(valor)) return []
  return valor
    .map((item) => (item && typeof item === 'object' ? String((item as Record<string, unknown>).nome ?? '') : ''))
    .filter(Boolean)
}
