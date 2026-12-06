import type { Negocio } from './api'
import { supabase } from './supabase'

export type TipoPergunta = 'texto_curto' | 'texto_longo' | 'opcao' | 'multipla' | 'sim_nao' | 'lista' | 'negocio' | 'servicos'

export interface ItemOpcao {
  valor: string
  rotulo: string
}

export interface CampoLista {
  chave: string
  rotulo: string
  tipo: 'texto' | 'texto_longo' | 'opcao' | 'sim_nao'
  itens?: ItemOpcao[]
}

export interface OpcoesPergunta {
  itens?: ItemOpcao[]
  campos?: CampoLista[]
  campo?: 'nome' | 'nicho' | 'cidade' | 'modo_operacao'
}

export interface Bloco {
  id: string
  chave: string
  ordem: number
  titulo: string
  descricao: string | null
  ativo: boolean
}

export interface Pergunta {
  id: string
  bloco_id: string
  chave: string
  ordem: number
  texto: string
  ajuda: string | null
  tipo: TipoPergunta
  opcoes: OpcoesPergunta
  obrigatoria: boolean
  nicho: string | null
  versao: number
  ativa: boolean
}

export type ValorResposta = string | string[] | boolean | Record<string, unknown>[] | null

export interface Servico {
  id: string
  negocio_id: string
  nome: string
  descricao: string | null
  profissao: string | null
  conselho: string | null
  responsavel_tecnico: string | null
  registro: string | null
  ordem: number
  ativo: boolean
}

export interface Mapa {
  id: string
  versao: number
  observacao: string | null
  criado_em: string
  conteudo: ConteudoMapa
}

export interface ConteudoMapa {
  negocio: { nome: string; nicho: string | null; cidade: string | null; modo_operacao: string }
  blocos: {
    chave: string
    titulo: string
    perguntas: { chave: string; texto: string; tipo: TipoPergunta; obrigatoria: boolean; valor: ValorResposta | number }[]
  }[]
  servicos: Omit<Servico, 'negocio_id' | 'ordem' | 'ativo'>[]
}

export const NICHOS: ItemOpcao[] = [
  { valor: 'escola-idiomas', rotulo: 'Escola de idiomas' },
  { valor: 'odonto-estetica', rotulo: 'Odontologia e estética' },
]

export const MODOS: ItemOpcao[] = [
  { valor: 'organico', rotulo: 'Só orgânico: calendário de posts, sem anúncio' },
  { valor: 'organico_turbinar', rotulo: 'Orgânico + Turbinar: posts e quais impulsionar pelo Instagram' },
  { valor: 'gerenciador', rotulo: 'Gerenciador de anúncios: grade de 9 criativos para campanhas' },
]

function falhar(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

/** Blocos ativos e as perguntas ativas que valem para o nicho do negócio. */
export async function carregarAnamnese(negocioId: string, nicho: string | null) {
  const [blocos, perguntas, respostas] = await Promise.all([
    supabase.from('anamnese_blocos').select('*').eq('ativo', true).order('ordem'),
    supabase.from('anamnese_perguntas').select('*').eq('ativa', true).order('ordem'),
    supabase.from('anamnese_respostas').select('pergunta_id, valor').eq('negocio_id', negocioId),
  ])
  falhar(blocos.error)
  falhar(perguntas.error)
  falhar(respostas.error)

  const aplicaveis = (perguntas.data as Pergunta[]).filter((p) => p.nicho === null || p.nicho === nicho)
  const valores: Record<string, ValorResposta> = {}
  for (const r of respostas.data ?? []) valores[r.pergunta_id as string] = r.valor as ValorResposta
  return { blocos: blocos.data as Bloco[], perguntas: aplicaveis, valores }
}

export async function salvarResposta(negocioId: string, perguntaId: string, valor: ValorResposta) {
  const { error } = await supabase.rpc('salvar_resposta', { p_negocio: negocioId, p_pergunta: perguntaId, p_valor: valor })
  falhar(error)
}

export async function salvarCampoNegocio(negocioId: string, campo: NonNullable<OpcoesPergunta['campo']>, valor: string | null) {
  const { error } = await supabase.from('negocios').update({ [campo]: valor }).eq('id', negocioId)
  falhar(error)
}

// ---------------------------------------------------------------------------
// Serviços
// ---------------------------------------------------------------------------

export async function listarServicos(negocioId: string) {
  const { data, error } = await supabase.from('servicos').select('*').eq('negocio_id', negocioId).order('ordem').order('criado_em')
  falhar(error)
  return data as Servico[]
}

export async function criarServico(negocioId: string, nome: string, ordem: number) {
  const { data, error } = await supabase.from('servicos').insert({ negocio_id: negocioId, nome, ordem }).select('*').single()
  falhar(error)
  return data as Servico
}

export async function atualizarServico(id: string, campos: Partial<Omit<Servico, 'id' | 'negocio_id'>>) {
  const { error } = await supabase.from('servicos').update(campos).eq('id', id)
  falhar(error)
}

export async function apagarServico(id: string) {
  const { error } = await supabase.from('servicos').delete().eq('id', id)
  falhar(error)
}

// ---------------------------------------------------------------------------
// Mapa
// ---------------------------------------------------------------------------

export async function publicarMapa(negocioId: string, observacao: string | null) {
  const { data, error } = await supabase.rpc('publicar_mapa', { p_negocio: negocioId, p_observacao: observacao })
  falhar(error)
  return data as number
}

export async function listarMapas(negocioId: string) {
  const { data, error } = await supabase
    .from('mapas')
    .select('id, versao, observacao, criado_em, conteudo')
    .eq('negocio_id', negocioId)
    .order('versao', { ascending: false })
  falhar(error)
  return data as Mapa[]
}

// ---------------------------------------------------------------------------
// Base global (superadmin)
// ---------------------------------------------------------------------------

export async function carregarBase() {
  const [blocos, perguntas] = await Promise.all([
    supabase.from('anamnese_blocos').select('*').order('ordem'),
    supabase.from('anamnese_perguntas').select('*').order('ordem'),
  ])
  falhar(blocos.error)
  falhar(perguntas.error)
  return { blocos: blocos.data as Bloco[], perguntas: perguntas.data as Pergunta[] }
}

export async function atualizarBloco(id: string, campos: Partial<Pick<Bloco, 'ordem' | 'titulo' | 'descricao' | 'ativo'>>) {
  const { error } = await supabase.from('anamnese_blocos').update(campos).eq('id', id)
  falhar(error)
}

export type CamposPergunta = Pick<Pergunta, 'bloco_id' | 'ordem' | 'texto' | 'ajuda' | 'tipo' | 'opcoes' | 'obrigatoria' | 'nicho' | 'ativa'>

export async function atualizarPergunta(id: string, campos: Partial<CamposPergunta>) {
  const { error } = await supabase.from('anamnese_perguntas').update(campos).eq('id', id)
  falhar(error)
}

export async function criarPergunta(campos: CamposPergunta & { chave: string }) {
  const { error } = await supabase.from('anamnese_perguntas').insert(campos)
  falhar(error)
}

/** Resposta preenchida? (para o progresso de cada bloco) */
export function estaRespondida(pergunta: Pergunta, valores: Record<string, ValorResposta>, negocio: Negocio, totalServicos: number) {
  if (pergunta.tipo === 'servicos') return totalServicos > 0
  if (pergunta.tipo === 'negocio') return Boolean(pergunta.opcoes.campo && negocio[pergunta.opcoes.campo])
  const valor = valores[pergunta.id]
  if (valor === null || valor === undefined) return false
  if (typeof valor === 'string') return valor.trim() !== ''
  if (Array.isArray(valor)) return valor.length > 0
  return true
}
