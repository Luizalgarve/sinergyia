import { useEffect, useMemo, useState } from 'react'

import type { Negocio } from '../../lib/api'
import {
  carregarAnamnese,
  estaRespondida,
  listarServicos,
  salvarCampoNegocio,
  salvarResposta,
  type Bloco,
  type Pergunta,
  type Servico,
  type ValorResposta,
} from '../../lib/anamnese'
import { CampoPergunta } from './CampoPergunta'
import { ServicosEditor } from './ServicosEditor'

interface Props {
  negocio: Negocio
  aoVoltar: () => void
  aoAbrirMapa: () => void
  /** Avisa a tela inicial quando um campo do negócio muda (nome, nicho, cidade, modo) */
  aoMudarNegocio: (negocio: Negocio) => void
}

/** Anamnese por blocos: cada resposta é salva sozinha; o mapa é publicado à parte. */
export function Anamnese({ negocio: negocioInicial, aoVoltar, aoAbrirMapa, aoMudarNegocio }: Props) {
  const [negocio, setNegocio] = useState(negocioInicial)
  const [blocos, setBlocos] = useState<Bloco[]>([])
  const [perguntas, setPerguntas] = useState<Pergunta[]>([])
  const [valores, setValores] = useState<Record<string, ValorResposta>>({})
  const [servicos, setServicos] = useState<Servico[]>([])
  const [blocoAtual, setBlocoAtual] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(true)

  const { id: negocioId, nicho } = negocio

  // Recarrega quando o nicho muda: perguntas de um nicho só aparecem para ele
  useEffect(() => {
    let cancelado = false
    Promise.all([carregarAnamnese(negocioId, nicho), listarServicos(negocioId)])
      .then(([anamnese, lista]) => {
        if (cancelado) return
        setBlocos(anamnese.blocos)
        setPerguntas(anamnese.perguntas)
        setValores(anamnese.valores)
        setServicos(lista)
        setBlocoAtual((atual) => atual ?? anamnese.blocos[0]?.id ?? null)
      })
      .catch((err: Error) => !cancelado && setErro(err.message))
      .finally(() => !cancelado && setCarregando(false))
    return () => {
      cancelado = true
    }
  }, [negocioId, nicho])

  const porBloco = useMemo(() => {
    const mapa = new Map<string, Pergunta[]>()
    for (const p of perguntas) mapa.set(p.bloco_id, [...(mapa.get(p.bloco_id) ?? []), p])
    return mapa
  }, [perguntas])

  const progresso = (blocoId: string) => {
    const obrigatorias = (porBloco.get(blocoId) ?? []).filter((p) => p.obrigatoria)
    const feitas = obrigatorias.filter((p) => estaRespondida(p, valores, negocio, servicos.length)).length
    return { feitas, total: obrigatorias.length }
  }

  const totalGeral = blocos.reduce(
    (soma, b) => {
      const { feitas, total } = progresso(b.id)
      return { feitas: soma.feitas + feitas, total: soma.total + total }
    },
    { feitas: 0, total: 0 },
  )

  async function gravarResposta(pergunta: Pergunta, valor: ValorResposta) {
    await salvarResposta(negocio.id, pergunta.id, valor)
    setValores((atuais) => ({ ...atuais, [pergunta.id]: valor }))
  }

  async function gravarNegocio(pergunta: Pergunta, valor: string | null) {
    const campo = pergunta.opcoes.campo
    if (!campo) return
    await salvarCampoNegocio(negocio.id, campo, valor)
    const atualizado = { ...negocio, [campo]: valor } as Negocio
    setNegocio(atualizado)
    aoMudarNegocio(atualizado)
  }

  if (carregando) return <p className="p-6 text-text-muted">Carregando a anamnese…</p>
  if (erro) return <p className="p-6 text-danger">{erro}</p>

  const indiceAtual = blocos.findIndex((b) => b.id === blocoAtual)
  const bloco = blocos[indiceAtual]

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 md:flex-row">
      <aside className="md:w-64 md:shrink-0">
        <button type="button" onClick={aoVoltar} className="text-sm text-text-muted hover:text-text">
          ← {negocio.nome}
        </button>
        <h1 className="mt-2 text-xl font-semibold">Anamnese</h1>
        <p className="mt-1 text-sm text-text-muted">
          {totalGeral.feitas} de {totalGeral.total} obrigatórias respondidas
        </p>
        <nav className="mt-4 space-y-1">
          {blocos.map((b) => {
            const { feitas, total } = progresso(b.id)
            const completo = total > 0 && feitas === total
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setBlocoAtual(b.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${b.id === blocoAtual ? 'bg-surface-2 text-text' : 'text-text-muted hover:bg-surface'}`}
              >
                <span>
                  {b.ordem}. {b.titulo}
                </span>
                <span className={completo ? 'text-accent' : ''}>{total > 0 ? `${feitas}/${total}` : ''}</span>
              </button>
            )
          })}
        </nav>
        <button type="button" onClick={aoAbrirMapa} className="mt-6 w-full rounded-lg bg-accent px-4 py-2 text-sm font-medium text-bg hover:bg-accent-dim hover:text-text">
          Ver e publicar o mapa
        </button>
      </aside>

      {bloco && (
        <main className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold">
            {bloco.ordem}. {bloco.titulo}
          </h2>
          {bloco.descricao && <p className="mt-1 text-sm text-text-muted">{bloco.descricao}</p>}

          <div className="mt-6 space-y-4">
            {(porBloco.get(bloco.id) ?? []).map((pergunta) =>
              pergunta.tipo === 'servicos' ? (
                <div key={pergunta.id} className="rounded-2xl border border-border bg-surface p-5">
                  <p className="font-medium">
                    {pergunta.texto}
                    {pergunta.obrigatoria && <span className="ml-1 text-accent">*</span>}
                  </p>
                  {pergunta.ajuda && <p className="mt-1 text-sm text-text-muted">{pergunta.ajuda}</p>}
                  <div className="mt-3">
                    <ServicosEditor negocioId={negocio.id} saude={negocio.nicho === 'odonto-estetica'} servicos={servicos} aoMudar={setServicos} />
                  </div>
                </div>
              ) : (
                <CampoPergunta
                  key={pergunta.id}
                  pergunta={pergunta}
                  valor={valores[pergunta.id] ?? null}
                  negocio={negocio}
                  salvarResposta={(valor) => gravarResposta(pergunta, valor)}
                  salvarNegocio={(valor) => gravarNegocio(pergunta, valor)}
                />
              ),
            )}
          </div>

          <div className="mt-6 flex justify-between">
            <button
              type="button"
              disabled={indiceAtual <= 0}
              onClick={() => setBlocoAtual(blocos[indiceAtual - 1]?.id ?? null)}
              className="text-sm text-text-muted hover:text-text disabled:opacity-30"
            >
              ← Bloco anterior
            </button>
            {indiceAtual < blocos.length - 1 ? (
              <button type="button" onClick={() => setBlocoAtual(blocos[indiceAtual + 1].id)} className="text-sm text-accent hover:underline">
                Próximo bloco →
              </button>
            ) : (
              <button type="button" onClick={aoAbrirMapa} className="text-sm text-accent hover:underline">
                Ver e publicar o mapa →
              </button>
            )}
          </div>
        </main>
      )}
    </div>
  )
}
