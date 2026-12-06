// Referências, gerações e criativos (etapa 3). Leitura e escrita direto no Supabase, sob a RLS;
// só o início de uma geração passa pela API (que chama a IA).
import { chamarApi } from './api'
import { supabase } from './supabase'

export type Plataforma = 'instagram' | 'tiktok' | 'youtube' | 'biblioteca_anuncios' | 'outra'

export const PLATAFORMAS: { valor: Plataforma; rotulo: string }[] = [
  { valor: 'instagram', rotulo: 'Instagram' },
  { valor: 'tiktok', rotulo: 'TikTok' },
  { valor: 'youtube', rotulo: 'YouTube' },
  { valor: 'biblioteca_anuncios', rotulo: 'Biblioteca de Anúncios' },
  { valor: 'outra', rotulo: 'Outra' },
]

export interface FichaReferencia {
  gancho?: string
  formato?: string
  ideia_central?: string
  por_que_funcionou?: string
  emocao?: string
  numeros_visiveis?: string
}

export const CAMPOS_FICHA: { chave: keyof FichaReferencia; rotulo: string; ajuda: string; longo?: boolean }[] = [
  { chave: 'ideia_central', rotulo: 'Ideia central', ajuda: 'O mecanismo que fez funcionar, sem falar do produto. Ex.: "erro comum + correção em 3 passos".', longo: true },
  { chave: 'gancho', rotulo: 'Gancho (3 primeiros segundos)', ajuda: 'O que aparece e o que se fala no começo.' },
  { chave: 'formato', rotulo: 'Formato', ajuda: 'Lista, como fazer, por que, dueto, encenação, fala para a câmera...' },
  { chave: 'emocao', rotulo: 'Emoção', ajuda: 'Curiosidade, alívio, indignação, humor...' },
  { chave: 'por_que_funcionou', rotulo: 'Por que funcionou', ajuda: 'Sua leitura: tensão, identificação, utilidade...', longo: true },
  { chave: 'numeros_visiveis', rotulo: 'Números visíveis', ajuda: 'Visualizações, curtidas, comentários (o que aparece no post).' },
]

export interface Referencia {
  id: string
  negocio_id: string
  link: string
  plataforma: Plataforma
  nicho_origem: string | null
  ficha: FichaReferencia
  observacao: string | null
  ativa: boolean
  criado_em: string
}

export type CamposReferencia = Pick<Referencia, 'link' | 'plataforma' | 'nicho_origem' | 'ficha' | 'observacao'>

export type Gravidade = 'bloqueio' | 'aviso' | 'info'

export interface Alerta {
  codigo: string
  regra: string
  trecho: string
  gravidade: Gravidade
}

export type TipoGeracao = 'ciclo' | 'fura_filas' | 'pontual'

export const TIPOS: { valor: TipoGeracao; rotulo: string; ajuda: string }[] = [
  { valor: 'ciclo', rotulo: 'Ciclo completo', ajuda: 'Conforme o modo do negócio: grade de 9 (Gerenciador) ou 3 fura-filas + C2 e C3 (Orgânico).' },
  { valor: 'fura_filas', rotulo: 'Só fura-filas', ajuda: '3 conteúdos de C1, fora da bolha do nicho.' },
  { valor: 'pontual', rotulo: 'Pedido pontual', ajuda: '1 a 3 criativos para um pedido seu ("objeção de preço", "prova").' },
]

export interface Geracao {
  id: string
  negocio_id: string
  mapa_versao: number
  tipo: TipoGeracao
  modo_operacao: string
  pedido: { perfis?: string[]; referencias?: string[]; texto?: string; quantidade?: number }
  situacao: 'processando' | 'concluida' | 'falhou'
  alertas: Alerta[]
  erro: string | null
  criado_em: string
  concluido_em: string | null
}

export interface ConteudoCriativo {
  nivel: 'C1' | 'C2' | 'C3'
  papel: string
  formato: string
  perfil: string
  angulo: string
  motivo: string
  cliche_evitado: string
  teste_da_bolha: { outro_poderia_postar: boolean; tema_e_o_produto: boolean; salvaria_ou_compartilharia: boolean; explicacao: string }
  eixos: { emocao: string; linguagem_visual: string; quem_aparece: string; tom: string }
  peca: 'reels' | 'estatico' | 'carrossel' | 'stories'
  headlines: string[]
  lettering: string
  roteiro: { tempo: string; imagem: string; fala: string; texto_tela: string }[]
  layout_estatico: string
  legenda: string
  chamada_para_acao: string
  servicos: string[]
  referencia_usada: string
  lacunas: string[]
  fontes_a_conferir: { afirmacao: string; fonte_sugerida: string }[]
  conformidade: { regra: string; observacao: string }[]
  producao: string
  turbinar: string
}

export type SituacaoCriativo = 'ideia' | 'aprovado' | 'produzido' | 'no_ar' | 'encerrado' | 'descartado'

export const SITUACOES: { valor: SituacaoCriativo; rotulo: string }[] = [
  { valor: 'ideia', rotulo: 'Ideia' },
  { valor: 'aprovado', rotulo: 'Aprovado' },
  { valor: 'produzido', rotulo: 'Produzido' },
  { valor: 'no_ar', rotulo: 'No ar' },
  { valor: 'encerrado', rotulo: 'Encerrado' },
  { valor: 'descartado', rotulo: 'Descartado' },
]

export interface CriativoLinha {
  id: string
  geracao_id: string
  ordem: number
  nivel: 'C1' | 'C2' | 'C3'
  conteudo: ConteudoCriativo
  alertas: Alerta[]
  situacao: SituacaoCriativo
}

// ---------------------------------------------------------------------------
// Referências
// ---------------------------------------------------------------------------

export async function listarReferencias(negocioId: string) {
  const { data, error } = await supabase
    .from('referencias')
    .select('id, negocio_id, link, plataforma, nicho_origem, ficha, observacao, ativa, criado_em')
    .eq('negocio_id', negocioId)
    .order('criado_em', { ascending: false })
  if (error) throw error
  return data as Referencia[]
}

export async function criarReferencia(negocioId: string, campos: CamposReferencia) {
  const { error } = await supabase.from('referencias').insert({ ...campos, negocio_id: negocioId })
  if (error) throw error
}

export async function atualizarReferencia(id: string, campos: Partial<CamposReferencia & { ativa: boolean }>) {
  const { error } = await supabase.from('referencias').update(campos).eq('id', id)
  if (error) throw error
}

export async function apagarReferencia(id: string) {
  const { error } = await supabase.from('referencias').delete().eq('id', id)
  if (error) throw error
}

// ---------------------------------------------------------------------------
// Gerações e criativos
// ---------------------------------------------------------------------------

/** Perfis de público da versão mais recente do mapa (null: nenhum mapa publicado). */
export async function perfisDoMapaAtual(negocioId: string): Promise<string[] | null> {
  const { data, error } = await supabase
    .from('mapas')
    .select('conteudo')
    .eq('negocio_id', negocioId)
    .order('versao', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  const conteudo = data.conteudo as { blocos: { perguntas: { chave: string; valor: unknown }[] }[] }
  const perfis = conteudo.blocos.flatMap((b) => b.perguntas).find((p) => p.chave === 'perfis_publico')?.valor
  return Array.isArray(perfis) ? perfis.map((p) => String((p as { nome?: unknown }).nome ?? '')).filter(Boolean) : []
}

export function iniciarGeracao(negocioId: string, tipo: TipoGeracao, pedido: Geracao['pedido']) {
  return chamarApi<{ id: string }>(`/negocios/${negocioId}/geracoes`, {
    method: 'POST',
    body: JSON.stringify({ tipo, pedido }),
  })
}

export async function listarGeracoes(negocioId: string) {
  const { data, error } = await supabase
    .from('geracoes')
    .select('id, negocio_id, mapa_versao, tipo, modo_operacao, pedido, situacao, alertas, erro, criado_em, concluido_em')
    .eq('negocio_id', negocioId)
    .order('criado_em', { ascending: false })
    .limit(30)
  if (error) throw error
  return data as Geracao[]
}

export async function listarCriativos(geracaoId: string) {
  const { data, error } = await supabase
    .from('criativos')
    .select('id, geracao_id, ordem, nivel, conteudo, alertas, situacao')
    .eq('geracao_id', geracaoId)
    .order('ordem')
  if (error) throw error
  return data as CriativoLinha[]
}

export async function mudarSituacao(criativoId: string, situacao: SituacaoCriativo) {
  const { error } = await supabase.from('criativos').update({ situacao }).eq('id', criativoId)
  if (error) throw error
}
