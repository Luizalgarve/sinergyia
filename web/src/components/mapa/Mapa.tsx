import { useEffect, useState } from 'react'

import type { Negocio } from '../../lib/api'
import { listarMapas, MODOS, NICHOS, publicarMapa, type ConteudoMapa, type Mapa as MapaVersao, type ValorResposta } from '../../lib/anamnese'
import { CLASSE_ENTRADA } from '../ui/estilos'

interface Props {
  negocio: Negocio
  aoVoltar: () => void
  aoEditar: () => void
}

/** Versões publicadas do mapa: cada uma é um retrato da anamnese naquele momento. */
export function Mapa({ negocio, aoVoltar, aoEditar }: Props) {
  const [versoes, setVersoes] = useState<MapaVersao[]>([])
  const [selecionada, setSelecionada] = useState<number | null>(null)
  const [observacao, setObservacao] = useState('')
  const [publicando, setPublicando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    let cancelado = false
    listarMapas(negocio.id)
      .then((lista) => {
        if (cancelado) return
        setVersoes(lista)
        setSelecionada((atual) => atual ?? lista[0]?.versao ?? null)
      })
      .catch((err: Error) => !cancelado && setErro(err.message))
    return () => {
      cancelado = true
    }
  }, [negocio.id, recarga])

  async function publicar() {
    setPublicando(true)
    setErro(null)
    try {
      const versao = await publicarMapa(negocio.id, observacao.trim() || null)
      setObservacao('')
      setSelecionada(versao)
      setRecarga((n) => n + 1)
    } catch (err) {
      setErro((err as Error).message)
    } finally {
      setPublicando(false)
    }
  }

  const atual = versoes.find((v) => v.versao === selecionada)

  return (
    <div className="mx-auto max-w-4xl p-6">
      <button type="button" onClick={aoVoltar} className="text-sm text-text-muted hover:text-text">
        ← {negocio.nome}
      </button>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Mapa do negócio</h1>
          <p className="mt-1 text-sm text-text-muted">
            Cada versão é um retrato da anamnese. Os criativos registram qual versão usaram.
          </p>
        </div>
        <button type="button" onClick={aoEditar} className="text-sm text-accent hover:underline">
          Editar a anamnese
        </button>
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-medium">Publicar nova versão</h2>
        <p className="mt-1 text-sm text-text-muted">Retrata as respostas e os serviços de agora. As versões anteriores ficam guardadas.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            maxLength={500}
            placeholder="O que mudou? (opcional) Ex.: preços de 2027"
            className={CLASSE_ENTRADA}
          />
          <button
            type="button"
            onClick={() => void publicar()}
            disabled={publicando}
            className="shrink-0 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-bg hover:bg-accent-dim hover:text-text disabled:opacity-50"
          >
            {publicando ? 'Publicando…' : 'Publicar versão'}
          </button>
        </div>
        {erro && <p className="mt-2 text-sm text-danger">{erro}</p>}
      </section>

      {versoes.length === 0 ? (
        <p className="mt-8 text-sm text-text-muted">Nenhuma versão publicada ainda.</p>
      ) : (
        <>
          <div className="mt-8 flex flex-wrap gap-2">
            {versoes.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelecionada(v.versao)}
                title={v.observacao ?? undefined}
                className={`rounded-full border px-3 py-1 text-sm ${v.versao === selecionada ? 'border-accent bg-accent/15' : 'border-border hover:border-accent'}`}
              >
                v{v.versao} · {new Date(v.criado_em).toLocaleDateString('pt-BR')}
              </button>
            ))}
          </div>
          {atual && <VersaoMapa conteudo={atual.conteudo} observacao={atual.observacao} />}
        </>
      )}
    </div>
  )
}

function VersaoMapa({ conteudo, observacao }: { conteudo: ConteudoMapa; observacao: string | null }) {
  const lacunas = conteudo.blocos.flatMap((b) => b.perguntas.filter((p) => p.obrigatoria && vazio(p.valor)).map((p) => `${b.titulo}: ${p.texto}`))

  return (
    <div className="mt-4 space-y-4">
      {observacao && <p className="text-sm text-text-muted">“{observacao}”</p>}
      {lacunas.length > 0 && (
        <div className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
          <p className="font-medium">Faltam {lacunas.length} respostas obrigatórias nesta versão</p>
          <p className="mt-1 text-text-muted">O gerador marca essas lacunas nos criativos em vez de inventar.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-text-muted">
            {lacunas.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
      {conteudo.blocos.map((bloco) => (
        <section key={bloco.chave} className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-medium">{bloco.titulo}</h2>
          <dl className="mt-3 space-y-3">
            {bloco.perguntas.map((p) => (
              <div key={p.chave}>
                <dt className="text-sm text-text-muted">{p.texto}</dt>
                <dd className="mt-1 text-sm whitespace-pre-wrap">
                  {p.tipo === 'servicos' ? <Servicos lista={conteudo.servicos} /> : <Valor valor={p.valor as ValorResposta} chave={p.chave} />}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}

function vazio(valor: unknown) {
  return valor === null || valor === undefined || valor === '' || (Array.isArray(valor) && valor.length === 0)
}

const ROTULOS: Record<string, string> = Object.fromEntries([...MODOS, ...NICHOS].map((i) => [i.valor, i.rotulo]))

function Valor({ valor, chave }: { valor: ValorResposta; chave: string }) {
  if (vazio(valor)) return <span className="text-text-muted italic">sem resposta</span>
  if (typeof valor === 'boolean') return <>{valor ? 'Sim' : 'Não'}</>
  if (typeof valor === 'string') return <>{chave === 'modo_operacao' || chave === 'nicho' ? (ROTULOS[valor] ?? valor) : valor}</>
  if (Array.isArray(valor) && valor.every((v) => typeof v === 'string')) return <>{(valor as string[]).join(', ')}</>
  return (
    <div className="space-y-2">
      {(valor as Record<string, unknown>[]).map((item, i) => (
        <div key={i} className="rounded-lg bg-surface-2 p-3">
          {Object.entries(item).map(([k, v]) => (
            <p key={k}>
              <span className="text-text-muted">{k.replace(/_/g, ' ')}: </span>
              {typeof v === 'boolean' ? (v ? 'sim' : 'não') : String(v ?? '')}
            </p>
          ))}
        </div>
      ))}
    </div>
  )
}

function Servicos({ lista }: { lista: ConteudoMapa['servicos'] }) {
  if (lista.length === 0) return <span className="text-text-muted italic">nenhum serviço</span>
  return (
    <ul className="space-y-1">
      {lista.map((s) => (
        <li key={s.id}>
          <span className="font-medium">{s.nome}</span>
          {s.descricao && <span className="text-text-muted"> · {s.descricao}</span>}
          {s.profissao && (
            <span className="text-text-muted">
              {' '}
              · {s.profissao}
              {s.conselho ? ` (${s.conselho}${s.registro ? ` ${s.registro}` : ''})` : ''}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
