import { Router } from 'express'

import { supabaseDoUsuario } from '../lib/supabase.js'
import { exigirUsuario, usuarioDaRequisicao } from '../middlewares/exigirUsuario.js'

export const euRouter = Router()

/**
 * GET /eu: quem está logado, as contas de que é membro e os negócios que pode acessar.
 * Tudo lido COMO o usuário (RLS): a API não tem como devolver o que o banco não deixaria ele ver.
 */
euRouter.get('/', exigirUsuario, async (_req, res, next) => {
  try {
    const usuario = usuarioDaRequisicao(res)
    const banco = supabaseDoUsuario(usuario.token)

    const [perfil, contas, negocios] = await Promise.all([
      banco.from('perfis').select('nome, eh_superadmin').eq('id', usuario.id).maybeSingle(),
      banco.from('contas').select('id, nome').order('criado_em'),
      banco.from('negocios').select('id, conta_id, nome, nicho, cidade, modo_operacao').order('criado_em'),
    ])
    for (const resposta of [perfil, contas, negocios]) if (resposta.error) throw resposta.error

    res.json({
      id: usuario.id,
      email: usuario.email,
      nome: perfil.data?.nome ?? null,
      ehSuperadmin: perfil.data?.eh_superadmin === true,
      contas: contas.data,
      negocios: negocios.data,
    })
  } catch (err) {
    next(err)
  }
})
