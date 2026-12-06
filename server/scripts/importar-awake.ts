// Preenche a anamnese da Awake no Supabase LOCAL e publica uma versão do mapa.
//
//   npm run importar-awake -- <email> <senha>
//
// Usa testes/anamnese-awake.json. Entra com o e-mail e a senha informados; se o usuário não
// existir no Supabase local, cria (já confirmado). Se ele ainda não tiver conta, cria a conta e o
// negócio. Depois grava os campos do negócio, troca os serviços pelos do arquivo, grava cada
// resposta pela mesma função do painel (salvar_resposta) e publica o mapa.
//
// Recusa qualquer Supabase que não seja o local (127.0.0.1 ou localhost).
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ_SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ARQUIVO = path.resolve(RAIZ_SERVER, '..', 'testes', 'anamnese-awake.json')
const OPCOES = { auth: { autoRefreshToken: false, persistSession: false } }

interface DadosAnamnese {
  negocio: { nome: string; nicho: string; cidade: string; modo_operacao: string }
  servicos: { nome: string; descricao?: string; profissao?: string; conselho?: string; responsavel_tecnico?: string; registro?: string }[]
  respostas: Record<string, unknown>
}

async function main() {
  const [email, senha] = process.argv.slice(2)
  if (!email || !senha) throw new Error('Uso: npm run importar-awake -- <email> <senha>')

  const ambiente = dotenv.parse(await readFile(path.join(RAIZ_SERVER, '.env')).catch(() => Buffer.from('')))
  const url = ambiente.SUPABASE_URL?.replace(/\/$/, '')
  const chaveServico = ambiente.SUPABASE_SERVICE_ROLE_KEY
  const chaveAnon = ambiente.SUPABASE_ANON_KEY
  if (!url || !chaveServico || !chaveAnon) throw new Error('Configure SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e SUPABASE_ANON_KEY em server/.env.')
  const host = new URL(url).hostname
  if (host !== '127.0.0.1' && host !== 'localhost') throw new Error(`SUPABASE_URL aponta para ${host}. Este script só roda no Supabase local.`)

  const dados = JSON.parse(await readFile(ARQUIVO, 'utf8')) as DadosAnamnese

  // Login (cria o usuário no Supabase local se ainda não existir)
  const banco = createClient(url, chaveAnon, OPCOES)
  let login = await banco.auth.signInWithPassword({ email, password: senha })
  if (login.error) {
    const servico = createClient(url, chaveServico, OPCOES)
    const criado = await servico.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome: 'Luiz' } })
    if (criado.error) throw new Error(`Não consegui entrar nem criar o usuário: ${login.error.message} / ${criado.error.message}`)
    console.log(`Usuário criado: ${email}`)
    login = await banco.auth.signInWithPassword({ email, password: senha })
    if (login.error) throw new Error(`Login falhou: ${login.error.message}`)
  }

  // Conta e negócio
  let { data: negocios, error } = await banco.from('negocios').select('id, nome').order('criado_em')
  if (error) throw error
  if (!negocios?.length) {
    const criado = await banco.rpc('criar_conta', { p_nome_conta: dados.negocio.nome, p_nome_negocio: dados.negocio.nome })
    if (criado.error) throw criado.error
    negocios = [{ id: criado.data as string, nome: dados.negocio.nome }]
    console.log('Conta e negócio criados.')
  }
  const negocioId = negocios[0].id
  {
    const { error: erroNegocio } = await banco.from('negocios').update(dados.negocio).eq('id', negocioId)
    if (erroNegocio) throw erroNegocio
  }

  // Serviços: troca os existentes pelos do arquivo
  {
    const apagar = await banco.from('servicos').delete().eq('negocio_id', negocioId)
    if (apagar.error) throw apagar.error
    const inserir = await banco.from('servicos').insert(dados.servicos.map((s, ordem) => ({ ...s, negocio_id: negocioId, ordem })))
    if (inserir.error) throw inserir.error
  }

  // Respostas, pela mesma função do painel
  const { data: perguntas, error: erroPerguntas } = await banco.from('anamnese_perguntas').select('id, chave')
  if (erroPerguntas) throw erroPerguntas
  const idDa = new Map((perguntas ?? []).map((p) => [p.chave as string, p.id as string]))
  let gravadas = 0
  for (const [chave, valor] of Object.entries(dados.respostas)) {
    const perguntaId = idDa.get(chave)
    if (!perguntaId) throw new Error(`A pergunta "${chave}" do arquivo não existe no banco.`)
    const { error: erroResposta } = await banco.rpc('salvar_resposta', { p_negocio: negocioId, p_pergunta: perguntaId, p_valor: valor })
    if (erroResposta) throw new Error(`Resposta "${chave}": ${erroResposta.message}`)
    gravadas++
  }

  const publicado = await banco.rpc('publicar_mapa', { p_negocio: negocioId, p_observacao: 'Importado de testes/anamnese-awake.json' })
  if (publicado.error) throw publicado.error

  console.log(`Negócio: ${dados.negocio.nome} (${negocioId})`)
  console.log(`Serviços: ${dados.servicos.length} · respostas: ${gravadas} · mapa publicado: versão ${publicado.data}`)
}

main().catch((err) => {
  console.error(`\nFalhou: ${(err as Error).message}`)
  process.exit(1)
})
