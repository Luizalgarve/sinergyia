import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { env } from '../config/env.js'

const OPCOES = { auth: { autoRefreshToken: false, persistSession: false } }

let admin: SupabaseClient | null = null

/** Cliente com a service_role key (ignora RLS). Só para o que o usuário não pode fazer sozinho. */
export function supabaseAdmin(): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error('SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY não configuradas (server/.env)')
  }
  admin ??= createClient(env.supabaseUrl, env.supabaseServiceRoleKey, OPCOES)
  return admin
}

/**
 * Cliente que age COMO o usuário logado (token da sessão dele): a RLS do banco vale também para o
 * que a API lê e grava em nome dele, como segunda barreira além das checagens da rota.
 */
export function supabaseDoUsuario(token: string): SupabaseClient {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error('SUPABASE_URL e SUPABASE_ANON_KEY não configuradas (server/.env)')
  }
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    ...OPCOES,
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}
