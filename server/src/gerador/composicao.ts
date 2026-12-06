// Quantos criativos de cada nível e papel cada pedido gera (M-GRADE).
import type { Criativo } from './esquema.js'

export type TipoGeracao = 'ciclo' | 'fura_filas' | 'pontual'
export type ModoOperacao = 'organico' | 'organico_turbinar' | 'gerenciador'

export interface Vaga {
  nivel: Criativo['nivel']
  papel: string
}

export interface Composicao {
  /** Vagas fixas. Vazio no pontual (a quantidade vem do pedido). */
  vagas: Vaga[]
  quantidade: number
  descricao: string
}

const FURA_FILA: Vaga = { nivel: 'C1', papel: 'fura-fila' }

export function composicaoDe(tipo: TipoGeracao, modo: ModoOperacao, quantidadePontual = 1): Composicao {
  if (tipo === 'pontual') {
    const quantidade = Math.min(Math.max(Math.trunc(quantidadePontual) || 1, 1), 3)
    return { vagas: [], quantidade, descricao: `${quantidade} criativo(s) para o pedido pontual, no nível que o pedido pedir` }
  }
  if (tipo === 'fura_filas') {
    const vagas = [FURA_FILA, FURA_FILA, FURA_FILA]
    return { vagas, quantidade: 3, descricao: '3 fura-filas (C1), com conceitos diferentes entre si' }
  }
  if (modo === 'gerenciador') {
    // M-GRADE-01 e 02: 3 C1, 3 C2, 3 C3 (prova, objeção, urgência real) num único conjunto
    const vagas: Vaga[] = [
      { nivel: 'C1', papel: 'topo' },
      { nivel: 'C1', papel: 'topo' },
      { nivel: 'C1', papel: 'topo' },
      { nivel: 'C2', papel: 'meio' },
      { nivel: 'C2', papel: 'meio' },
      { nivel: 'C2', papel: 'meio' },
      { nivel: 'C3', papel: 'prova' },
      { nivel: 'C3', papel: 'objeção' },
      { nivel: 'C3', papel: 'urgência' },
    ]
    return { vagas, quantidade: 9, descricao: 'grade de 9 para um único conjunto de anúncios: 3 C1, 3 C2 e 3 C3 (1 prova, 1 objeção, 1 urgência real)' }
  }
  // M-GRADE-03: orgânico (com ou sem Turbinar): 3 fura-filas + posts de C2 e C3 para quem chega ao perfil
  const vagas: Vaga[] = [
    FURA_FILA,
    FURA_FILA,
    FURA_FILA,
    { nivel: 'C2', papel: 'meio' },
    { nivel: 'C3', papel: 'prova' },
    { nivel: 'C3', papel: 'objeção' },
  ]
  const turbinar = modo === 'organico_turbinar' ? ' Só os fura-filas são turbinados.' : ''
  return {
    vagas,
    quantidade: 6,
    descricao: `ciclo orgânico: 3 fura-filas (C1), 1 post de C2 e 2 de C3 (1 prova, 1 objeção) para quem chega ao perfil.${turbinar}`,
  }
}
