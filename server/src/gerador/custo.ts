// Custo estimado de cada chamada, em dólares, pela tabela pública da Anthropic (preço por milhão
// de tokens, conferida em 06/12/2026). É estimativa para formar o preço do produto: a fatura da
// Anthropic é a fonte oficial. Atualize a tabela quando o preço mudar.

interface Preco {
  entrada: number
  saida: number
  cacheEscrita: number // gravação no cache de 5 minutos (1,25 × entrada)
  cacheLeitura: number
}

export const MODELO_GERADOR = 'claude-opus-5-5'

const PRECOS: Record<string, Preco> = {
  'claude-opus-5-5': { entrada: 4, saida: 20, cacheEscrita: 5, cacheLeitura: 0.2 },
  // Modelos que podem atender quando o principal recusa (fallback do servidor)
  'claude-opus-5': { entrada: 5, saida: 25, cacheEscrita: 6.25, cacheLeitura: 0.5 },
  'claude-opus-4-8': { entrada: 5, saida: 25, cacheEscrita: 6.25, cacheLeitura: 0.5 },
  'claude-sonnet-5-5': { entrada: 2, saida: 10, cacheEscrita: 2.5, cacheLeitura: 0.1 },
}

export interface Tokens {
  entrada: number
  cacheEscrita: number
  cacheLeitura: number
  saida: number
}

/** Custo em dólares. Modelo fora da tabela: usa o preço do modelo do gerador e avisa no log. */
export function custoEstimado(modelo: string, t: Tokens): number {
  let preco = PRECOS[modelo]
  if (!preco) {
    console.warn(`[custo] modelo sem preço na tabela: ${modelo}; usando o de ${MODELO_GERADOR}`)
    preco = PRECOS[MODELO_GERADOR]
  }
  const total =
    (t.entrada * preco.entrada + t.cacheEscrita * preco.cacheEscrita + t.cacheLeitura * preco.cacheLeitura + t.saida * preco.saida) / 1_000_000
  return Math.round(total * 1_000_000) / 1_000_000
}
