import { useEffect, useState } from 'react'

import type { Negocio } from '../../lib/api'
import {
  iniciarGeracao,
  listarCriativos,
  listarGeracoes,
  listarReferencias,
  perfisDoMapaAtual,
  TIPOS,
  type CriativoLinha,
  type Geracao,
  type Referencia,
  type TipoGeracao,
} from '../../lib/gerador'
import { CLASSE_ENTRADA } from '../ui/estilos'
import { CartaoCriativo, ListaAlertas } from './CartaoCriativo'

interface Props {
  negocio: Negocio
  aoVoltar: () => void
  aoAbrirMapa: () => void
  aoAbrirReferencias: () => void
}

const ROTULO_TIPO = Object.fromEntries(TIPOS.map((t) => [t.valor, t.rotulo])) as Record<TipoGeracao, string>
const ROTULO_SITUACAO: Record<Geracao['situacao'], string> = { processando: 'gerando…', concluida: 'pronta', falhou: 'falhou' }
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

/** Pede uma geração e mostra as gerações do negócio com os cartões. */
export function Gerador({ negocio, aoVoltar, aoAbrirMapa, aoAbrirReferencias }: Props) {
  const [perfisMapa, setPerfisMapa] = useState<string[] | null | undefined>(undefined)
  const [referencias, setReferencias] = useState<Referencia[]>([])
  const [geracoes, setGeracoes] = useState<Geracao[]>([])
  const [selecionada, setSelecionada] = useState<string | null>(null)
  const [criativos, setCriativos] = useState<CriativoLinha[]>([])

  const [tipo, setTipo] = useState<TipoGeracao>('ciclo')
  const [perfis, setPerfis] = useState<string[]>([])
  const [refsEscolhidas, setRefsEscolhidas] = useState<string[]>([])
  const [texto, setTexto] = useState('')
  const [quantidade, setQuantidade] = useState(1)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [recarga, setRecarga] = useState(0)
  const [recargaCriativos, setRecargaCriativos] = useState(0)

  // Mapa (perfis) e referências ativas
  useEffect(() => {
    let cancelado = false
    Promise.all([perfisDoMapaAtual(negocio.id), listarReferencias(negocio.id)])
      .then(([p, refs]) => {
        if (cancelado) return
        setPerfisMapa(p)
        setReferencias(refs.filter((r) => r.ativa))
      })
      .catch((err: Error) => !cancelado && setErro(err.message))
    return () => {
      cancelado = true
    }
  }, [negocio.id])

  // Gerações; enquanto alguma estiver processando, consulta de novo a cada 5 segundos
  const algumaProcessando = geracoes.some((g) => g.situacao === 'processando')
  useEffect(() => {
    let cancelado = false
    const carregar = () =>
      listarGeracoes(negocio.id)
        .then((lista) => {
          if (cancelado) return
          setGeracoes(lista)
          setSelecionada((atual) => atual ?? lista[0]?.id ?? null)
        })
        .catch((err: Error) => !cancelado && setErro(err.message))
    void carregar()
    const timer = algumaProcessando ? window.setInterval(carregar, 5000) : undefined
    return () => {
      cancelado = true
      if (timer) window.clearInterval(timer)
    }
  }, [negocio.id, recarga, algumaProcessando])

  const geracaoAtual = geracoes.find((g) => g.id === selecionada)
  const situacaoAtual = geracaoAtual?.situacao

  useEffect(() => {
    if (!selecionada || situacaoAtual !== 'concluida') return
    let cancelado = false
    listarCriativos(selecionada)
      .then((lista) => !cancelado && setCriativos(lista))
      .catch((err: Error) => !cancelado && setErro(err.message))
    return () => {
      cancelado = true
    }
  }, [selecionada, situacaoAtual, recargaCriativos])

  const alternar = (lista: string[], item: string) => (lista.includes(item) ? lista.filter((i) => i !== item) : [...lista, item])

  async function gerar() {
    if (tipo === 'pontual' && !texto.trim()) {
      setErro('Descreva o pedido pontual.')
      return
    }
    setEnviando(true)
    setErro(null)
    try {
      const { id } = await iniciarGeracao(negocio.id, tipo, {
        ...(perfis.length > 0 ? { perfis } : {}),
        ...(refsEscolhidas.length > 0 ? { referencias: refsEscolhidas } : {}),
        ...(texto.trim() ? { texto: texto.trim() } : {}),
        ...(tipo === 'pontual' ? { quantidade } : {}),
      })
      setSelecionada(id)
      setCriativos([])
      setRecarga((n) => n + 1)
    } catch (err) {
      setErro((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl p-6">
      <button type="button" onClick={aoVoltar} className="text-sm text-text-muted hover:text-text">
        ← {negocio.nome}
      </button>
      <h1 className="mt-2 text-xl font-semibold">Gerador de criativos</h1>

      {perfisMapa === null && (
        <div className="mt-4 rounded-lg border border-warning/50 bg-warning/10 px-3 py-2 text-sm">
          O gerador usa o mapa publicado.{' '}
          <button type="button" onClick={aoAbrirMapa} className="text-accent hover:underline">
            Publique o mapa do negócio
          </button>{' '}
          antes de gerar.
        </div>
      )}

      <section className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="grid gap-2 sm:grid-cols-3">
          {TIPOS.map((t) => (
            <button
              key={t.valor}
              type="button"
              onClick={() => setTipo(t.valor)}
              className={`rounded-xl border p-3 text-left text-sm ${tipo === t.valor ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/60'}`}
            >
              <span className="font-medium">{t.rotulo}</span>
              <span className="mt-1 block text-xs text-text-muted">{t.ajuda}</span>
            </button>
          ))}
        </div>

        {perfisMapa && perfisMapa.length > 0 && (
          <div>
            <p className="mb-1 text-sm text-text-muted">Perfis de público (nenhum marcado: o gerador escolhe)</p>
            <div className="flex flex-wrap gap-2">
              {perfisMapa.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPerfis((l) => alternar(l, p))}
                  className={`rounded-full border px-3 py-1 text-sm ${perfis.includes(p) ? 'border-accent bg-accent/15' : 'border-border'}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="mb-1 text-sm text-text-muted">
            Referências (até 5) ·{' '}
            <button type="button" onClick={aoAbrirReferencias} className="text-accent hover:underline">
              cadastrar
            </button>
          </p>
          {referencias.length === 0 ? (
            <p className="text-sm text-text-muted">Nenhuma referência ativa.</p>
          ) : (
            <div className="space-y-1">
              {referencias.map((r) => (
                <label key={r.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={refsEscolhidas.includes(r.id)}
                    disabled={!refsEscolhidas.includes(r.id) && refsEscolhidas.length >= 5}
                    onChange={() => setRefsEscolhidas((l) => alternar(l, r.id))}
                  />
                  <span>
                    {r.ficha.ideia_central ?? r.link}
                    {r.nicho_origem && <span className="text-text-muted"> · {r.nicho_origem}</span>}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <label className="block">
          <span className="mb-1 block text-sm text-text-muted">{tipo === 'pontual' ? 'O que você precisa?' : 'Orientação extra (opcional)'}</span>
          <textarea
            rows={2}
            maxLength={2000}
            className={CLASSE_ENTRADA}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={tipo === 'pontual' ? 'Ex.: quebrar a objeção de preço de quem pergunta o valor antes de entender o método' : 'Ex.: foco na turma nova de fevereiro'}
          />
        </label>
        {tipo === 'pontual' && (
          <label className="flex items-center gap-2 text-sm">
            Quantidade
            <select className={`${CLASSE_ENTRADA} w-20`} value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))}>
              {[1, 2, 3].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        )}

        {erro && <p className="text-sm text-danger">{erro}</p>}
        <button
          type="button"
          onClick={gerar}
          disabled={enviando || algumaProcessando || !perfisMapa}
          className="rounded-lg bg-accent px-5 py-2 font-medium text-bg hover:bg-accent-dim hover:text-text disabled:opacity-50"
        >
          {enviando ? 'Enviando…' : algumaProcessando ? 'Gerando… (1 a 3 minutos)' : 'Gerar'}
        </button>
      </section>

      {geracoes.length > 0 && (
        <section className="mt-8">
          <div className="flex flex-wrap gap-2">
            {geracoes.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setSelecionada(g.id)
                  setCriativos([])
                }}
                className={`rounded-full border px-3 py-1 text-sm ${g.id === selecionada ? 'border-accent bg-accent/15' : 'border-border'}`}
              >
                {dataHora(g.criado_em)} · {ROTULO_TIPO[g.tipo]} · {ROTULO_SITUACAO[g.situacao]}
              </button>
            ))}
          </div>

          {geracaoAtual && (
            <div className="mt-6 space-y-4">
              <p className="text-sm text-text-muted">
                Mapa versão {geracaoAtual.mapa_versao} · modo {geracaoAtual.modo_operacao}
                {geracaoAtual.pedido.texto && ` · pedido: ${geracaoAtual.pedido.texto}`}
              </p>
              {geracaoAtual.situacao === 'processando' && <p className="text-sm">Gerando… a página atualiza sozinha.</p>}
              {geracaoAtual.situacao === 'falhou' && <p className="rounded-lg border border-danger/60 bg-danger/10 px-3 py-2 text-sm">{geracaoAtual.erro ?? 'A geração falhou.'}</p>}
              {geracaoAtual.situacao === 'concluida' && (
                <>
                  {geracaoAtual.alertas.filter((a) => a.codigo === 'DIAGNOSTICO').map((a, i) => (
                    <div key={i} className="rounded-2xl border border-border bg-surface p-4 text-sm">
                      <h2 className="text-xs font-medium uppercase tracking-wide text-text-muted">Diagnóstico</h2>
                      <p className="mt-1 whitespace-pre-wrap">{a.trecho}</p>
                    </div>
                  ))}
                  <ListaAlertas alertas={geracaoAtual.alertas.filter((a) => a.codigo !== 'DIAGNOSTICO')} />
                  {criativos.map((c) => (
                    <CartaoCriativo key={c.id} criativo={c} aoMudar={() => setRecargaCriativos((n) => n + 1)} />
                  ))}
                </>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
