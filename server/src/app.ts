import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'

import { env } from './config/env.js'
import { euRouter } from './routes/eu.js'
import { geracoesRouter } from './routes/geracoes.js'
import { healthRouter } from './routes/health.js'

export function createApp() {
  const app = express()
  const emProducao = env.nodeEnv === 'production'

  // Atrás do proxy do Render: o endereço de quem chama (req.ip) vem do cabeçalho que ele acrescenta
  app.set('trust proxy', 1)

  // Em produção, só o painel (WEB_ORIGIN) chama a API pelo navegador. Fora dela, qualquer origem
  app.use(cors({ origin: emProducao ? env.webOrigins : '*' }))
  app.use(express.json({ limit: '1mb' }))

  app.use('/health', healthRouter)
  app.use('/eu', euRouter)
  app.use('/negocios', geracoesRouter)

  // Erros não tratados viram JSON (o painel exibe o campo "erro"). Em produção, o detalhe
  // (mensagens do banco, nomes de tabelas e regras) fica só no log do servidor
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err)
    const mensagem = emProducao ? null : (err as { message?: string } | null)?.message
    res.status(500).json({ erro: mensagem || 'Erro interno do servidor.' })
  })

  return app
}
