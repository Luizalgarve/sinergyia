import { supabase } from './supabase'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3333').replace(/\/$/, '')

/** Chama a API do servidor (server/) autenticando com o token da sessão do Supabase. */
export async function chamarApi<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token

  let resposta: Response
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new Error(`Não foi possível conectar à API em ${API_URL}. O servidor (npm run dev:server) está rodando?`)
  }

  if (resposta.status === 204) return undefined as T
  const corpo = await resposta.json().catch(() => null)
  if (!resposta.ok) throw new Error(corpo?.erro ?? `Erro ${resposta.status} ao chamar a API.`)
  return corpo as T
}

export interface Negocio {
  id: string
  conta_id: string
  nome: string
  nicho: string | null
  cidade: string | null
  modo_operacao: 'organico' | 'organico_turbinar' | 'gerenciador'
}

export interface Eu {
  id: string
  email: string | null
  nome: string | null
  ehSuperadmin: boolean
  contas: { id: string; nome: string }[]
  negocios: Negocio[]
}
