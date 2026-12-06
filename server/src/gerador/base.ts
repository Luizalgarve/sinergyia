// Lê a base de conhecimento (método e nichos) da pasta base-conhecimento do projeto.
// Fica em arquivo, versionada no Git, para a etapa 3. A tabela base_regras (editável pelo
// superadmin) vem depois, quando a checagem precisar de regras por linha.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// src/gerador ou dist/gerador → raiz do projeto
const RAIZ_PROJETO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const PASTA_BASE = path.join(RAIZ_PROJETO, 'base-conhecimento')

const cache = new Map<string, string>()

async function lerArquivo(relativo: string): Promise<string> {
  const emCache = cache.get(relativo)
  if (emCache !== undefined) return emCache
  const texto = await readFile(path.join(PASTA_BASE, relativo), 'utf8')
  // Em produção o arquivo não muda sem novo deploy; em desenvolvimento, relê a cada geração
  if (process.env.NODE_ENV === 'production') cache.set(relativo, texto)
  return texto
}

export function lerMetodo(): Promise<string> {
  return lerArquivo('metodo.md')
}

export async function lerNicho(nicho: string): Promise<string> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nicho)) throw new Error(`Nicho inválido: ${nicho}`)
  try {
    return await lerArquivo(path.join('nichos', `${nicho}.md`))
  } catch {
    throw new Error(`A base de conhecimento não tem o nicho "${nicho}" (base-conhecimento/nichos/${nicho}.md).`)
  }
}
