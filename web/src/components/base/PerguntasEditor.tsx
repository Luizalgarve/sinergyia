import { useEffect, useState } from 'react'

import {
  atualizarBloco,
  atualizarPergunta,
  carregarBase,
  criarPergunta,
  NICHOS,
  type Bloco,
  type CamposPergunta,
  type Pergunta,
  type TipoPergunta,
} from '../../lib/anamnese'
import { CLASSE_ENTRADA } from '../ui/estilos'
import { Status, type EstadoSalvamento } from '../ui/Status'

const TIPOS: { valor: TipoPergunta; rotulo: string }[] = [
  { valor: 'texto_curto', rotulo: 'Texto curto' },
  { valor: 'texto_longo', rotulo: 'Texto longo' },
  { valor: 'opcao', rotulo: 'Uma opção' },
  { valor: 'multipla', rotulo: 'Várias opções' },
  { valor: 'sim_nao', rotulo: 'Sim ou não' },
  { valor: 'lista', rotulo: 'Lista de registros' },
  { valor: 'negocio', rotulo: 'Campo do negócio' },
  { valor: 'servicos', rotulo: 'Serviços' },
]

/** Base de conhecimento (só superadmin): blocos e perguntas da anamnese. Nada se apaga: desativa-se. */
export function PerguntasEditor({ aoVoltar }: { aoVoltar: () => void }) {
  const [blocos, setBlocos] = useState<Bloco[]>([])
  const [perguntas, setPerguntas] = useState<Pergunta[]>([])
  const [erro, setErro] = useState<string | null>(null)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    let cancelado = false
    carregarBase()
      .then((base) => {
        if (cancelado) return
        setBlocos(base.blocos)
        setPerguntas(base.perguntas)
      })
      .catch((err: Error) => !cancelado && setErro(err.message))
    return () => {
      cancelado = true
    }
  }, [recarga])

  const recarregar = () => setRecarga((n) => n + 1)

  return (
    <div className="mx-auto max-w-4xl p-6">
      <button type="button" onClick={aoVoltar} className="text-sm text-text-muted hover:text-text">
        ← Início
      </button>
      <h1 className="mt-2 text-xl font-semibold">Perguntas da anamnese</h1>
      <p className="mt-1 text-sm text-text-muted">
        Mudar o texto, o tipo ou as opções cria uma nova versão da pergunta; as respostas antigas guardam a versão que responderam.
      </p>
      {erro && <p className="mt-4 text-sm text-danger">{erro}</p>}

      <div className="mt-6 space-y-6">
        {blocos.map((bloco) => (
          <EditorBloco
            key={bloco.id}
            bloco={bloco}
            perguntas={perguntas.filter((p) => p.bloco_id === bloco.id)}
            aoMudar={recarregar}
          />
        ))}
      </div>
    </div>
  )
}

function useSalvar() {
  const [estado, setEstado] = useState<EstadoSalvamento>('parado')
  const [erro, setErro] = useState<string | null>(null)
  async function salvar(acao: () => Promise<void>) {
    setEstado('salvando')
    setErro(null)
    try {
      await acao()
      setEstado('salvo')
    } catch (err) {
      setErro((err as Error).message)
      setEstado('erro')
    }
  }
  return { estado, erro, salvar }
}

function EditorBloco({ bloco, perguntas, aoMudar }: { bloco: Bloco; perguntas: Pergunta[]; aoMudar: () => void }) {
  const { estado, erro, salvar } = useSalvar()
  const [titulo, setTitulo] = useState(bloco.titulo)
  const [descricao, setDescricao] = useState(bloco.descricao ?? '')
  const [criando, setCriando] = useState(false)

  return (
    <section className={`rounded-2xl border border-border bg-surface p-5 ${bloco.ativo ? '' : 'opacity-60'}`}>
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-text-muted">
          Bloco {bloco.ordem} · {bloco.chave}
        </span>
        <div className="flex items-center gap-3">
          <Status estado={estado} erro={erro} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={bloco.ativo} onChange={(e) => void salvar(() => atualizarBloco(bloco.id, { ativo: e.target.checked })).then(aoMudar)} />
            Ativo
          </label>
        </div>
      </div>
      <input
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        onBlur={() => titulo.trim() && titulo !== bloco.titulo && void salvar(() => atualizarBloco(bloco.id, { titulo: titulo.trim() }))}
        className={`${CLASSE_ENTRADA} mt-2 font-medium`}
      />
      <input
        value={descricao}
        onChange={(e) => setDescricao(e.target.value)}
        onBlur={() => descricao !== (bloco.descricao ?? '') && void salvar(() => atualizarBloco(bloco.id, { descricao: descricao.trim() || null }))}
        placeholder="Descrição do bloco"
        className={`${CLASSE_ENTRADA} mt-2 text-sm`}
      />

      <div className="mt-4 space-y-3">
        {perguntas.map((p) => (
          <EditorPergunta key={p.id} pergunta={p} aoMudar={aoMudar} />
        ))}
      </div>

      {criando ? (
        <NovaPergunta
          bloco={bloco}
          ordem={Math.max(0, ...perguntas.map((p) => p.ordem)) + 1}
          aoCriar={() => {
            setCriando(false)
            aoMudar()
          }}
          aoCancelar={() => setCriando(false)}
        />
      ) : (
        <button type="button" onClick={() => setCriando(true)} className="mt-4 rounded-lg border border-dashed border-border px-4 py-2 text-sm hover:border-accent">
          + Nova pergunta
        </button>
      )}
    </section>
  )
}

function EditorPergunta({ pergunta, aoMudar }: { pergunta: Pergunta; aoMudar: () => void }) {
  const { estado, erro, salvar } = useSalvar()
  const [aberta, setAberta] = useState(false)
  const [texto, setTexto] = useState(pergunta.texto)
  const [ajuda, setAjuda] = useState(pergunta.ajuda ?? '')
  const [opcoes, setOpcoes] = useState(JSON.stringify(pergunta.opcoes, null, 2))

  const gravar = (campos: Partial<CamposPergunta>) => void salvar(() => atualizarPergunta(pergunta.id, campos)).then(aoMudar)

  return (
    <div className={`rounded-xl border border-border bg-surface-2 p-3 ${pergunta.ativa ? '' : 'opacity-60'}`}>
      <button type="button" onClick={() => setAberta(!aberta)} className="flex w-full items-start justify-between gap-3 text-left">
        <span className="text-sm">
          {pergunta.ordem}. {pergunta.texto}
          {pergunta.obrigatoria && <span className="ml-1 text-accent">*</span>}
        </span>
        <span className="shrink-0 text-xs text-text-muted">
          {pergunta.tipo} · v{pergunta.versao}
          {pergunta.nicho ? ` · ${pergunta.nicho}` : ''}
        </span>
      </button>

      {aberta && (
        <div className="mt-3 space-y-3">
          <div className="flex justify-between text-xs text-text-muted">
            <span>chave: {pergunta.chave}</span>
            <Status estado={estado} erro={erro} />
          </div>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={() => texto.trim() && texto !== pergunta.texto && gravar({ texto: texto.trim() })} rows={2} className={CLASSE_ENTRADA} />
          <textarea
            value={ajuda}
            onChange={(e) => setAjuda(e.target.value)}
            onBlur={() => ajuda !== (pergunta.ajuda ?? '') && gravar({ ajuda: ajuda.trim() || null })}
            rows={2}
            placeholder="Ajuda (aparece abaixo da pergunta)"
            className={`${CLASSE_ENTRADA} text-sm`}
          />
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pergunta.obrigatoria} onChange={(e) => gravar({ obrigatoria: e.target.checked })} />
              Obrigatória
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={pergunta.ativa} onChange={(e) => gravar({ ativa: e.target.checked })} />
              Ativa
            </label>
            <label className="flex items-center gap-2">
              Ordem
              <input type="number" defaultValue={pergunta.ordem} onBlur={(e) => Number(e.target.value) !== pergunta.ordem && gravar({ ordem: Number(e.target.value) })} className={`${CLASSE_ENTRADA} w-20 py-1`} />
            </label>
            <label className="flex items-center gap-2">
              Nicho
              <select value={pergunta.nicho ?? ''} onChange={(e) => gravar({ nicho: e.target.value || null })} className={`${CLASSE_ENTRADA} py-1`}>
                <option value="">Todos</option>
                {NICHOS.map((n) => (
                  <option key={n.valor} value={n.valor}>
                    {n.rotulo}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {['opcao', 'multipla', 'lista', 'negocio'].includes(pergunta.tipo) && (
            <label className="block">
              <span className="mb-1 block text-xs text-text-muted">Opções (JSON)</span>
              <textarea
                value={opcoes}
                onChange={(e) => setOpcoes(e.target.value)}
                onBlur={() => {
                  try {
                    const novas = JSON.parse(opcoes)
                    if (JSON.stringify(novas) !== JSON.stringify(pergunta.opcoes)) gravar({ opcoes: novas })
                  } catch {
                    void salvar(async () => {
                      throw new Error('JSON inválido: as opções não foram salvas.')
                    })
                  }
                }}
                rows={6}
                className={`${CLASSE_ENTRADA} font-mono text-xs`}
              />
            </label>
          )}
        </div>
      )}
    </div>
  )
}

function NovaPergunta({ bloco, ordem, aoCriar, aoCancelar }: { bloco: Bloco; ordem: number; aoCriar: () => void; aoCancelar: () => void }) {
  const [chave, setChave] = useState('')
  const [texto, setTexto] = useState('')
  const [tipo, setTipo] = useState<TipoPergunta>('texto_longo')
  const [nicho, setNicho] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function criar() {
    setErro(null)
    try {
      await criarPergunta({
        bloco_id: bloco.id,
        chave: chave.trim(),
        ordem,
        texto: texto.trim(),
        ajuda: null,
        tipo,
        opcoes: {},
        obrigatoria: false,
        nicho: nicho || null,
        ativa: true,
      })
      aoCriar()
    } catch (err) {
      setErro((err as Error).message)
    }
  }

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-accent/40 p-4">
      <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Texto da pergunta" className={CLASSE_ENTRADA} />
      <div className="grid gap-3 sm:grid-cols-3">
        <input
          value={chave}
          onChange={(e) => setChave(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
          placeholder="chave_unica"
          className={`${CLASSE_ENTRADA} font-mono text-sm`}
        />
        <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoPergunta)} className={CLASSE_ENTRADA}>
          {TIPOS.map((t) => (
            <option key={t.valor} value={t.valor}>
              {t.rotulo}
            </option>
          ))}
        </select>
        <select value={nicho} onChange={(e) => setNicho(e.target.value)} className={CLASSE_ENTRADA}>
          <option value="">Todos os nichos</option>
          {NICHOS.map((n) => (
            <option key={n.valor} value={n.valor}>
              {n.rotulo}
            </option>
          ))}
        </select>
      </div>
      <p className="text-xs text-text-muted">Para "uma opção", "várias opções" e "lista", configure as opções depois de criar.</p>
      {erro && <p className="text-sm text-danger">{erro}</p>}
      <div className="flex gap-3">
        <button type="button" onClick={() => void criar()} disabled={!chave || !texto.trim()} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-bg disabled:opacity-50">
          Criar
        </button>
        <button type="button" onClick={aoCancelar} className="text-sm text-text-muted hover:text-text">
          Cancelar
        </button>
      </div>
    </div>
  )
}
