// Teste de isolamento COMPLETO: Supabase de verdade (login, RLS) + rotas da API.
//
//   npm run testar-isolamento
//
// Roda SÓ no Supabase local (supabase start) e se recusa a rodar em qualquer outro endereço.
// Lê SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e SUPABASE_ANON_KEY de server/.env.
//
// Cria dois empresários (A e B), cada um com a própria conta e negócio, e um superadmin. Confere,
// sem login e logado, que ninguém vê nem altera o que não é seu, no banco e na API. No fim apaga
// tudo o que criou, mesmo se falhar.
//
// O teste rápido do banco (sem Docker) é o npm run testar-rls; este aqui confirma o mesmo com o
// login de verdade e com a API.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { readFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OPCOES = { auth: { autoRefreshToken: false, persistSession: false } }

interface Resultado {
  grupo: string
  descricao: string
  ok: boolean
  detalhe: string
}
const resultados: Resultado[] = []
function registrar(grupo: string, descricao: string, ok: boolean, detalhe = '') {
  resultados.push({ grupo, descricao, ok, detalhe })
}

interface RespostaBanco {
  data: unknown
  error: { code?: string; message: string } | null
}

async function esperarErro(grupo: string, descricao: string, operacao: PromiseLike<RespostaBanco>) {
  const { error } = await operacao
  registrar(grupo, descricao, Boolean(error), error ? `recusado (${error.code ?? error.message})` : 'foi ACEITO')
}

async function esperarNada(grupo: string, descricao: string, operacao: PromiseLike<RespostaBanco>) {
  const { data, error } = await operacao
  const linhas = Array.isArray(data) ? data.length : data ? 1 : 0
  registrar(grupo, descricao, Boolean(error) || linhas === 0, error ? `recusado (${error.code ?? ''})` : `${linhas} linha(s)`)
}

async function esperarLinhas(grupo: string, descricao: string, esperado: number, operacao: PromiseLike<RespostaBanco>) {
  const { data, error } = await operacao
  const linhas = Array.isArray(data) ? data.length : data ? 1 : 0
  registrar(grupo, descricao, !error && linhas === esperado, error ? `ERRO (${error.message})` : `${linhas} linha(s), esperado ${esperado}`)
}

async function main() {
  const ambiente = dotenv.parse(await readFile(path.join(RAIZ_SERVER, '.env')).catch(() => Buffer.from('')))
  const url = ambiente.SUPABASE_URL?.replace(/\/$/, '')
  const chaveServico = ambiente.SUPABASE_SERVICE_ROLE_KEY
  const chaveAnon = ambiente.SUPABASE_ANON_KEY
  if (!url || !chaveServico || !chaveAnon) {
    throw new Error('Configure SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e SUPABASE_ANON_KEY em server/.env (valores do "supabase start").')
  }
  const host = new URL(url).hostname
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new Error(`SUPABASE_URL aponta para ${host}. Este teste só roda no Supabase local (127.0.0.1).`)
  }
  console.log(`Supabase local: ${url}\n`)

  // A API lê o ambiente ao ser importada: aponta para o Supabase local ANTES do import
  process.env.SUPABASE_URL = url
  process.env.SUPABASE_SERVICE_ROLE_KEY = chaveServico
  process.env.SUPABASE_ANON_KEY = chaveAnon
  const { createApp } = await import('../src/app.js')
  const servidor = createApp().listen(0)
  const baseApi = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`

  const servico = createClient(url, chaveServico, OPCOES)
  const semLogin = createClient(url, chaveAnon, OPCOES)
  const sufixo = Date.now().toString(36)
  const usuariosCriados: string[] = []
  const contasCriadas: string[] = []

  async function api(caminho: string, token?: string) {
    const resposta = await fetch(`${baseApi}${caminho}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
    return { status: resposta.status, corpo: (await resposta.json().catch(() => null)) as Record<string, unknown> | null }
  }

  /** Cria um usuário confirmado e devolve um cliente logado como ele. */
  async function criarUsuario(apelido: string): Promise<{ id: string; token: string; banco: SupabaseClient }> {
    const email = `isolamento-${apelido}-${sufixo}@teste.local`
    const senha = `Senha-${sufixo}-${apelido}!`
    const { data, error } = await servico.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
      user_metadata: { nome: `Teste ${apelido}` },
    })
    if (error || !data.user) throw new Error(`Não criei o usuário ${apelido}: ${error?.message}`)
    usuariosCriados.push(data.user.id)

    const banco = createClient(url!, chaveAnon!, OPCOES)
    const login = await banco.auth.signInWithPassword({ email, password: senha })
    if (login.error || !login.data.session) throw new Error(`Login de ${apelido} falhou: ${login.error?.message}`)
    return { id: data.user.id, token: login.data.session.access_token, banco }
  }

  try {
    // -----------------------------------------------------------------------
    // Cenário
    // -----------------------------------------------------------------------
    const A = await criarUsuario('a')
    const B = await criarUsuario('b')
    const S = await criarUsuario('super')
    const { error: erroSuper } = await servico.from('perfis').update({ eh_superadmin: true }).eq('id', S.id)
    if (erroSuper) throw new Error(`Não marquei o superadmin: ${erroSuper.message}`)

    const criarA = await A.banco.rpc('criar_conta', { p_nome_conta: 'Conta A', p_nome_negocio: 'Escola A', p_nicho: 'escola-idiomas' })
    const criarB = await B.banco.rpc('criar_conta', { p_nome_conta: 'Conta B', p_nome_negocio: 'Clínica B', p_nicho: 'odonto-estetica' })
    if (criarA.error || criarB.error) throw new Error(`criar_conta falhou: ${criarA.error?.message ?? criarB.error?.message}`)
    const negocioA = criarA.data as string
    const negocioB = criarB.data as string
    const { data: negocios } = await servico.from('negocios').select('id, conta_id').in('id', [negocioA, negocioB])
    const contaA = negocios?.find((n) => n.id === negocioA)?.conta_id as string
    const contaB = negocios?.find((n) => n.id === negocioB)?.conta_id as string
    contasCriadas.push(contaA, contaB)

    // -----------------------------------------------------------------------
    // Banco: sem login
    // -----------------------------------------------------------------------
    for (const tabela of ['perfis', 'contas', 'membros', 'negocios']) {
      await esperarNada('Banco sem login', `não lê ${tabela}`, semLogin.from(tabela).select('*'))
    }
    await esperarErro('Banco sem login', 'não cria conta', semLogin.rpc('criar_conta', { p_nome_conta: 'x', p_nome_negocio: 'y' }))

    // -----------------------------------------------------------------------
    // Banco: entre contas
    // -----------------------------------------------------------------------
    await esperarLinhas('Banco entre contas', 'A vê só o próprio negócio', 1, A.banco.from('negocios').select('id'))
    await esperarNada('Banco entre contas', 'A não vê o negócio de B', A.banco.from('negocios').select('id').eq('id', negocioB))
    await esperarNada('Banco entre contas', 'A não vê a conta de B', A.banco.from('contas').select('id').eq('id', contaB))
    await esperarNada('Banco entre contas', 'A não altera o negócio de B', A.banco.from('negocios').update({ nome: 'invadido' }).eq('id', negocioB).select('id'))
    await esperarErro('Banco entre contas', 'A não apaga o negócio de B', A.banco.from('negocios').delete().eq('id', negocioB).select('id'))
    await esperarErro('Banco entre contas', 'A não move o negócio para a conta de B', A.banco.from('negocios').update({ conta_id: contaB }).eq('id', negocioA))
    await esperarErro('Banco entre contas', 'A não cria negócio na conta de B', A.banco.from('negocios').insert({ conta_id: contaB, nome: 'intruso' }))
    await esperarErro('Banco entre contas', 'A não entra como membro da conta de B', A.banco.from('membros').insert({ conta_id: contaB, usuario_id: A.id }))
    await esperarErro('Banco entre contas', 'A não se promove a superadmin', A.banco.from('perfis').update({ eh_superadmin: true }).eq('id', A.id))
    await esperarErro('Banco entre contas', 'A não cria segunda conta', A.banco.rpc('criar_conta', { p_nome_conta: 'Outra', p_nome_negocio: 'Outro' }))
    {
      const { data } = await servico.from('negocios').select('nome').eq('id', negocioB).single()
      registrar('Banco entre contas', 'o negócio de B continua intacto', data?.nome === 'Clínica B', String(data?.nome))
    }

    // -----------------------------------------------------------------------
    // Banco: superadmin
    // -----------------------------------------------------------------------
    {
      const { data, error } = await S.banco.from('negocios').select('id').in('id', [negocioA, negocioB])
      registrar('Banco superadmin', 'lê os negócios das duas contas', !error && data?.length === 2, `${data?.length ?? 0} linha(s)`)
    }
    await esperarNada('Banco superadmin', 'não altera negócio de cliente pelo painel', S.banco.from('negocios').update({ nome: 'x' }).eq('id', negocioA).select('id'))

    // -----------------------------------------------------------------------
    // API
    // -----------------------------------------------------------------------
    {
      const r = await api('/eu')
      registrar('API', 'GET /eu sem token é recusado', r.status === 401, `status ${r.status}`)
    }
    {
      const r = await api('/eu', 'token-falso')
      registrar('API', 'GET /eu com token falso é recusado', r.status === 401, `status ${r.status}`)
    }
    {
      const r = await api('/eu', A.token)
      const ids = ((r.corpo?.negocios as { id: string }[] | undefined) ?? []).map((n) => n.id)
      registrar('API', 'GET /eu de A traz só o negócio de A', r.status === 200 && ids.length === 1 && ids[0] === negocioA, `status ${r.status}, ${ids.length} negócio(s)`)
    }
    {
      const r = await api('/eu', B.token)
      const ids = ((r.corpo?.negocios as { id: string }[] | undefined) ?? []).map((n) => n.id)
      registrar('API', 'GET /eu de B traz só o negócio de B', r.status === 200 && ids.length === 1 && ids[0] === negocioB, `status ${r.status}, ${ids.length} negócio(s)`)
    }
    {
      const r = await api('/eu', S.token)
      const ids = ((r.corpo?.negocios as { id: string }[] | undefined) ?? []).map((n) => n.id)
      registrar('API', 'GET /eu do superadmin traz os dois', r.corpo?.ehSuperadmin === true && ids.includes(negocioA) && ids.includes(negocioB), `${ids.length} negócio(s)`)
    }
  } finally {
    // -----------------------------------------------------------------------
    // Limpeza (contas primeiro: apagam negócios e membros em cascata)
    // -----------------------------------------------------------------------
    if (contasCriadas.length) await servico.from('contas').delete().in('id', contasCriadas)
    for (const id of usuariosCriados) await servico.auth.admin.deleteUser(id)
    servidor.close()
  }

  let grupoAtual = ''
  for (const r of resultados) {
    if (r.grupo !== grupoAtual) {
      grupoAtual = r.grupo
      console.log(`\n${r.grupo}`)
    }
    console.log(`  ${r.ok ? 'ok   ' : 'FALHA'} ${r.descricao}${r.detalhe ? `  (${r.detalhe})` : ''}`)
  }
  const falhas = resultados.filter((r) => !r.ok).length
  console.log(`\n${resultados.length - falhas} de ${resultados.length} verificações passaram.`)
  if (falhas > 0) process.exit(1)
}

main().catch((err) => {
  console.error(`\nFalhou: ${(err as Error).message}`)
  process.exit(1)
})
