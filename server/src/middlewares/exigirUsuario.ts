import type { NextFunction, Request, Response } from 'express'

import { supabaseAdmin } from '../lib/supabase.js'

export interface UsuarioAutenticado {
  id: string
  email: string | null
  ehSuperadmin: boolean
  /** Token da sessão: consultas feitas com ele passam pela RLS do próprio usuário. */
  token: string
}

/**
 * Valida o token do Supabase enviado pelo painel (Authorization: Bearer <access_token>) e guarda o
 * usuário em res.locals.usuario. Qualquer usuário logado com perfil passa; o acesso a cada negócio
 * é decidido pela RLS e pelas rotas.
 */
export async function exigirUsuario(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!token) {
    res.status(401).json({ erro: 'Sessão não informada.' })
    return
  }

  try {
    const admin = supabaseAdmin()
    const { data, error } = await admin.auth.getUser(token)
    if (error || !data.user) {
      res.status(401).json({ erro: 'Sessão inválida ou expirada. Entre novamente.' })
      return
    }

    const { data: perfil, error: erroPerfil } = await admin
      .from('perfis')
      .select('eh_superadmin')
      .eq('id', data.user.id)
      .maybeSingle()
    if (erroPerfil) throw erroPerfil
    if (!perfil) {
      res.status(403).json({ erro: 'Perfil de acesso não encontrado.' })
      return
    }

    res.locals.usuario = {
      id: data.user.id,
      email: data.user.email ?? null,
      ehSuperadmin: perfil.eh_superadmin === true,
      token,
    } satisfies UsuarioAutenticado
    next()
  } catch (err) {
    next(err)
  }
}

export function usuarioDaRequisicao(res: Response) {
  return res.locals.usuario as UsuarioAutenticado
}
