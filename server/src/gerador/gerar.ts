// Processa uma geração já iniciada por iniciar_geracao() (que conferiu acesso, mapa e limites):
// monta o prompt, chama a IA, valida, grava os criativos e o custo, e conclui a geração.
// Roda com a service_role (depois da checagem do banco), fora do ciclo da requisição.
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'

import { supabaseAdmin } from '../lib/supabase.js'
import { lerMetodo, lerNicho } from './base.js'
import { composicaoDe, type ModoOperacao, type TipoGeracao } from './composicao.js'
import { custoEstimado, MODELO_GERADOR } from './custo.js'
import { GradeSchema, type Grade } from './esquema.js'
import type { ConteudoMapa } from './mapa.js'
import { montarPrompt, type ReferenciaPrompt } from './prompt.js'
import { validarGrade } from './validar.js'

interface PedidoGeracao {
  perfis?: unknown
  referencias?: unknown
  texto?: unknown
  quantidade?: unknown
}

let cliente: Anthropic | null = null
function anthropic(): Anthropic {
  // Credenciais: ANTHROPIC_API_KEY no server/.env (ou o login do "ant auth login" na máquina de dev)
  cliente ??= new Anthropic()
  return cliente
}

const listaDeTextos = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : [])

async function marcarFalha(geracaoId: string, mensagem: string) {
  await supabaseAdmin()
    .from('geracoes')
    .update({ situacao: 'falhou', erro: mensagem.slice(0, 2000), concluido_em: new Date().toISOString() })
    .eq('id', geracaoId)
    .eq('situacao', 'processando')
}

/** Ângulos das últimas 3 gerações concluídas do negócio (M-DIV-03), sem os descartados. */
async function historicoDeAngulos(negocioId: string, geracaoAtual: string): Promise<string[]> {
  const banco = supabaseAdmin()
  const { data: anteriores, error } = await banco
    .from('geracoes')
    .select('id')
    .eq('negocio_id', negocioId)
    .eq('situacao', 'concluida')
    .neq('id', geracaoAtual)
    .order('criado_em', { ascending: false })
    .limit(3)
  if (error) throw error
  if (!anteriores?.length) return []
  const { data: criativos, error: erroCriativos } = await banco
    .from('criativos')
    .select('angulo')
    .eq('negocio_id', negocioId)
    .in('geracao_id', anteriores.map((g) => g.id))
    .neq('situacao', 'descartado')
  if (erroCriativos) throw erroCriativos
  return [...new Set((criativos ?? []).map((c) => c.angulo as string))]
}

export async function processarGeracao(geracaoId: string): Promise<void> {
  const banco = supabaseAdmin()
  try {
    const { data: geracao, error } = await banco
      .from('geracoes')
      .select('id, negocio_id, mapa_id, mapa_versao, tipo, modo_operacao, pedido, situacao')
      .eq('id', geracaoId)
      .single()
    if (error) throw error
    if (geracao.situacao !== 'processando') return

    const { data: mapa, error: erroMapa } = await banco.from('mapas').select('conteudo').eq('id', geracao.mapa_id).single()
    if (erroMapa) throw erroMapa
    const conteudo = mapa.conteudo as ConteudoMapa

    const pedido = (geracao.pedido ?? {}) as PedidoGeracao
    const idsReferencias = listaDeTextos(pedido.referencias)
    let referencias: ReferenciaPrompt[] = []
    if (idsReferencias.length > 0) {
      // Sempre filtrando pelo negócio da geração (iniciar_geracao já conferiu; aqui é a segunda barreira)
      const { data, error: erroRefs } = await banco
        .from('referencias')
        .select('link, plataforma, nicho_origem, ficha, observacao')
        .eq('negocio_id', geracao.negocio_id)
        .in('id', idsReferencias)
      if (erroRefs) throw erroRefs
      referencias = (data ?? []) as ReferenciaPrompt[]
    }

    const tipo = geracao.tipo as TipoGeracao
    const modo = geracao.modo_operacao as ModoOperacao
    const composicao = composicaoDe(tipo, modo, Number(pedido.quantidade) || 1)
    const historicoAngulos = await historicoDeAngulos(geracao.negocio_id, geracao.id)
    const prompt = montarPrompt({
      metodo: await lerMetodo(),
      nicho: await lerNicho(conteudo.negocio.nicho),
      mapa: conteudo,
      mapaVersao: geracao.mapa_versao,
      tipo,
      modo,
      composicao,
      perfis: listaDeTextos(pedido.perfis),
      textoPedido: typeof pedido.texto === 'string' ? pedido.texto : '',
      referencias,
      historicoAngulos,
    })

    const resposta = await anthropic().beta.messages.parse({
      model: MODELO_GERADOR,
      max_tokens: 32000,
      // Se o modelo principal recusar, a própria API refaz no modelo de reserva
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: 'high', format: betaZodOutputFormat(GradeSchema) },
      system: prompt.system,
      messages: [{ role: 'user', content: prompt.usuario }],
    })

    // Custo primeiro: a chamada foi cobrada mesmo que a resposta não sirva
    const uso = resposta.usage
    const modeloUsado = resposta.model
    const tokens = {
      entrada: uso.input_tokens,
      cacheEscrita: uso.cache_creation_input_tokens ?? 0,
      cacheLeitura: uso.cache_read_input_tokens ?? 0,
      saida: uso.output_tokens,
    }
    const custo = custoEstimado(modeloUsado, tokens)
    const { error: erroUso } = await banco.from('uso_ia').insert({
      negocio_id: geracao.negocio_id,
      geracao_id: geracao.id,
      servico: 'geracao',
      modelo: modeloUsado,
      tokens_entrada: tokens.entrada,
      tokens_cache_escrita: tokens.cacheEscrita,
      tokens_cache_leitura: tokens.cacheLeitura,
      tokens_saida: tokens.saida,
      custo_estimado_usd: custo,
    })
    if (erroUso) console.error('[gerador] não gravou o uso de IA', erroUso)

    if (resposta.stop_reason === 'refusal') {
      await marcarFalha(geracao.id, 'A IA recusou o pedido. Revise o pedido e as referências e tente de novo.')
      return
    }
    if (resposta.stop_reason === 'max_tokens') {
      await marcarFalha(geracao.id, 'A resposta da IA veio cortada (limite de tamanho). Tente um pedido menor.')
      return
    }
    const grade = resposta.parsed_output as Grade | null
    if (!grade) {
      await marcarFalha(geracao.id, 'A IA não devolveu o formato esperado.')
      return
    }

    const validacao = validarGrade(grade, composicao, conteudo, historicoAngulos)
    const linhas = grade.criativos.map((c, i) => ({
      geracao_id: geracao.id,
      negocio_id: geracao.negocio_id,
      ordem: i + 1,
      nivel: c.nivel,
      formato: c.formato,
      perfil: c.perfil,
      angulo: c.angulo,
      conteudo: c,
      alertas: validacao.porCriativo[i],
    }))
    if (linhas.length > 0) {
      const { error: erroCriativos } = await banco.from('criativos').insert(linhas)
      if (erroCriativos) throw erroCriativos
    }

    const { error: erroFim } = await banco
      .from('geracoes')
      .update({
        situacao: 'concluida',
        concluido_em: new Date().toISOString(),
        modelo: modeloUsado,
        custo_estimado_usd: custo,
        alertas: [{ codigo: 'DIAGNOSTICO', regra: 'Diagnóstico da grade', trecho: grade.diagnostico, gravidade: 'info' }, ...validacao.geracao],
      })
      .eq('id', geracao.id)
    if (erroFim) throw erroFim
  } catch (err) {
    console.error(`[gerador] geração ${geracaoId} falhou`, err)
    const mensagem =
      err instanceof Anthropic.AuthenticationError
        ? 'A chave da IA não está configurada ou é inválida (ANTHROPIC_API_KEY no servidor).'
        : err instanceof Anthropic.RateLimitError
          ? 'A IA está com limite de uso no momento. Tente de novo em alguns minutos.'
          : err instanceof Anthropic.APIError
            ? `A IA respondeu com erro (${err.status ?? 'sem código'}). Tente de novo.`
            : 'Erro interno ao gerar. Tente de novo.'
    await marcarFalha(geracaoId, mensagem).catch((e) => console.error('[gerador] não marcou a falha', e))
  }
}
