import { Router } from 'express'
import { z } from 'zod'

import { processarGeracao } from '../gerador/gerar.js'
import { supabaseDoUsuario } from '../lib/supabase.js'
import { exigirUsuario, usuarioDaRequisicao } from '../middlewares/exigirUsuario.js'

export const geracoesRouter = Router()

const Corpo = z.object({
  tipo: z.enum(['ciclo', 'fura_filas', 'pontual']),
  pedido: z
    .object({
      perfis: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
      referencias: z.array(z.uuid()).max(5).optional(),
      texto: z.string().max(2000).optional(),
      quantidade: z.number().int().min(1).max(3).optional(),
    })
    .strict()
    .default({}),
})

// Erros esperados do iniciar_geracao() (mensagem pronta para o usuário)
const ERROS_DO_BANCO: Record<string, number> = { '42501': 404, '22023': 400, '55000': 409, '54000': 429 }

/**
 * POST /negocios/:negocioId/geracoes: inicia uma geração. O banco (iniciar_geracao, como o
 * usuário) confere o acesso, o mapa publicado e os limites; a API responde na hora com o id e
 * processa em segundo plano. O painel acompanha a situação pela tabela geracoes.
 */
geracoesRouter.post('/:negocioId/geracoes', exigirUsuario, async (req, res, next) => {
  try {
    const usuario = usuarioDaRequisicao(res)
    const negocioId = z.uuid().safeParse(req.params.negocioId)
    if (!negocioId.success) {
      res.status(404).json({ erro: 'Negócio não encontrado.' })
      return
    }
    const corpo = Corpo.safeParse(req.body)
    if (!corpo.success) {
      res.status(400).json({ erro: 'Pedido inválido.' })
      return
    }

    const { data, error } = await supabaseDoUsuario(usuario.token).rpc('iniciar_geracao', {
      p_negocio: negocioId.data,
      p_tipo: corpo.data.tipo,
      p_pedido: corpo.data.pedido,
    })
    if (error) {
      const status = error.code ? ERROS_DO_BANCO[error.code] : undefined
      if (status) {
        res.status(status).json({ erro: error.message })
        return
      }
      throw error
    }

    const geracaoId = data as string
    res.status(202).json({ id: geracaoId })
    // Fora do ciclo da requisição: falhas ficam registradas na própria geração
    void processarGeracao(geracaoId)
  } catch (err) {
    next(err)
  }
})
