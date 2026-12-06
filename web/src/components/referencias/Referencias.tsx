import { useEffect, useState } from 'react'

import type { Negocio } from '../../lib/api'
import {
  apagarReferencia,
  atualizarReferencia,
  CAMPOS_FICHA,
  criarReferencia,
  listarReferencias,
  PLATAFORMAS,
  type CamposReferencia,
  type FichaReferencia,
  type Referencia,
} from '../../lib/gerador'
import { CLASSE_ENTRADA } from '../ui/estilos'

interface Props {
  negocio: Negocio
  aoVoltar: () => void
}

const VAZIA: CamposReferencia = { link: '', plataforma: 'instagram', nicho_origem: '', ficha: {}, observacao: '' }

/** Fichas de referências em texto: link + o que fez o conteúdo funcionar (M-REF). */
export function Referencias({ negocio, aoVoltar }: Props) {
  const [lista, setLista] = useState<Referencia[]>([])
  const [form, setForm] = useState<CamposReferencia>(VAZIA)
  const [editando, setEditando] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    let cancelado = false
    listarReferencias(negocio.id)
      .then((dados) => !cancelado && setLista(dados))
      .catch((err: Error) => !cancelado && setErro(err.message))
    return () => {
      cancelado = true
    }
  }, [negocio.id, recarga])

  const mudarFicha = (chave: keyof FichaReferencia, valor: string) => setForm((f) => ({ ...f, ficha: { ...f.ficha, [chave]: valor } }))

  async function salvar() {
    const link = form.link.trim()
    if (!/^https?:\/\//i.test(link)) {
      setErro('Cole o link completo, começando com https://')
      return
    }
    if (!form.ficha.ideia_central?.trim()) {
      setErro('Preencha a ideia central: é o que o gerador adapta.')
      return
    }
    const ficha = Object.fromEntries(Object.entries(form.ficha).map(([k, v]) => [k, (v ?? '').trim()]).filter(([, v]) => v)) as FichaReferencia
    const campos: CamposReferencia = {
      link,
      plataforma: form.plataforma,
      nicho_origem: form.nicho_origem?.trim() || null,
      ficha,
      observacao: form.observacao?.trim() || null,
    }
    setSalvando(true)
    setErro(null)
    try {
      if (editando) await atualizarReferencia(editando, campos)
      else await criarReferencia(negocio.id, campos)
      setForm(VAZIA)
      setEditando(null)
      setRecarga((n) => n + 1)
    } catch (err) {
      setErro((err as Error).message)
    } finally {
      setSalvando(false)
    }
  }

  function editar(r: Referencia) {
    setEditando(r.id)
    setForm({ link: r.link, plataforma: r.plataforma, nicho_origem: r.nicho_origem ?? '', ficha: r.ficha, observacao: r.observacao ?? '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function acao(fn: () => Promise<void>) {
    setErro(null)
    try {
      await fn()
      setRecarga((n) => n + 1)
    } catch (err) {
      setErro((err as Error).message)
    }
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <button type="button" onClick={aoVoltar} className="text-sm text-text-muted hover:text-text">
        ← {negocio.nome}
      </button>
      <h1 className="mt-2 text-xl font-semibold">Referências</h1>
      <p className="mt-1 text-sm text-text-muted">
        Conteúdos que funcionaram, de <strong>qualquer nicho</strong>. O gerador adapta a ideia central ao seu negócio, nunca o texto, a imagem ou a música do original.
      </p>

      <section className="mt-6 space-y-3 rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-medium">{editando ? 'Editar referência' : 'Nova referência'}</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
          <label className="block">
            <span className="mb-1 block text-sm text-text-muted">Link</span>
            <input className={CLASSE_ENTRADA} value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://www.instagram.com/reel/..." />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm text-text-muted">Plataforma</span>
            <select className={CLASSE_ENTRADA} value={form.plataforma} onChange={(e) => setForm({ ...form, plataforma: e.target.value as CamposReferencia['plataforma'] })}>
              {PLATAFORMAS.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-sm text-text-muted">Nicho de origem</span>
          <input className={CLASSE_ENTRADA} value={form.nicho_origem ?? ''} onChange={(e) => setForm({ ...form, nicho_origem: e.target.value })} placeholder="Ex.: culinária, finanças pessoais, humor" />
        </label>
        {CAMPOS_FICHA.map((campo) => (
          <label key={campo.chave} className="block">
            <span className="mb-1 block text-sm text-text-muted">
              {campo.rotulo}
              {campo.chave === 'ideia_central' && <span className="text-danger"> *</span>}
            </span>
            {campo.longo ? (
              <textarea rows={2} className={CLASSE_ENTRADA} value={form.ficha[campo.chave] ?? ''} onChange={(e) => mudarFicha(campo.chave, e.target.value)} />
            ) : (
              <input className={CLASSE_ENTRADA} value={form.ficha[campo.chave] ?? ''} onChange={(e) => mudarFicha(campo.chave, e.target.value)} />
            )}
            <span className="mt-1 block text-xs text-text-muted">{campo.ajuda}</span>
          </label>
        ))}
        <label className="block">
          <span className="mb-1 block text-sm text-text-muted">Observação</span>
          <textarea rows={2} className={CLASSE_ENTRADA} value={form.observacao ?? ''} onChange={(e) => setForm({ ...form, observacao: e.target.value })} />
        </label>
        {erro && <p className="text-sm text-danger">{erro}</p>}
        <div className="flex gap-3">
          <button type="button" onClick={salvar} disabled={salvando} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-bg hover:bg-accent-dim hover:text-text disabled:opacity-50">
            {salvando ? 'Salvando…' : editando ? 'Salvar alterações' : 'Adicionar'}
          </button>
          {editando && (
            <button type="button" onClick={() => { setEditando(null); setForm(VAZIA) }} className="text-sm text-text-muted hover:text-text">
              Cancelar
            </button>
          )}
        </div>
      </section>

      <section className="mt-6 space-y-3">
        {lista.length === 0 && <p className="text-sm text-text-muted">Nenhuma referência ainda.</p>}
        {lista.map((r) => (
          <article key={r.id} className={`rounded-2xl border border-border bg-surface p-4 ${r.ativa ? '' : 'opacity-60'}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <a href={r.link} target="_blank" rel="noreferrer noopener" className="block truncate text-sm text-accent hover:underline">
                  {r.link}
                </a>
                <p className="text-xs text-text-muted">
                  {[PLATAFORMAS.find((p) => p.valor === r.plataforma)?.rotulo, r.nicho_origem].filter(Boolean).join(' · ')}
                  {!r.ativa && ' · arquivada'}
                </p>
              </div>
              <div className="flex gap-3 text-sm">
                <button type="button" onClick={() => editar(r)} className="text-text-muted hover:text-text">
                  Editar
                </button>
                <button type="button" onClick={() => acao(() => atualizarReferencia(r.id, { ativa: !r.ativa }))} className="text-text-muted hover:text-text">
                  {r.ativa ? 'Arquivar' : 'Reativar'}
                </button>
                <button
                  type="button"
                  onClick={() => window.confirm('Apagar esta referência?') && acao(() => apagarReferencia(r.id))}
                  className="text-danger hover:underline"
                >
                  Apagar
                </button>
              </div>
            </div>
            {r.ficha.ideia_central && <p className="mt-2 text-sm">{r.ficha.ideia_central}</p>}
          </article>
        ))}
      </section>
    </div>
  )
}
