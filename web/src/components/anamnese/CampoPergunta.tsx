import { useState } from 'react'

import type { Negocio } from '../../lib/api'
import { MODOS, NICHOS, type CampoLista, type Pergunta, type ValorResposta } from '../../lib/anamnese'
import { CLASSE_ENTRADA } from '../ui/estilos'
import { Status, type EstadoSalvamento } from '../ui/Status'

interface Props {
  pergunta: Pergunta
  valor: ValorResposta
  negocio: Negocio
  salvarResposta: (valor: ValorResposta) => Promise<void>
  salvarNegocio: (valor: string | null) => Promise<void>
}

/** Uma pergunta da anamnese, com salvamento automático (ao sair do campo ou ao escolher). */
export function CampoPergunta({ pergunta, valor, negocio, salvarResposta, salvarNegocio }: Props) {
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

  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-4">
        <p className="font-medium">
          {pergunta.texto}
          {pergunta.obrigatoria && <span className="ml-1 text-accent" title="Obrigatória">*</span>}
        </p>
        <Status estado={estado} erro={erro} />
      </div>
      {pergunta.ajuda && <p className="mt-1 text-sm text-text-muted">{pergunta.ajuda}</p>}
      <div className="mt-3">
        <Entrada
          pergunta={pergunta}
          valor={valor}
          negocio={negocio}
          aoSalvar={(novo) => salvar(() => salvarResposta(novo))}
          aoSalvarNegocio={(novo) => salvar(() => salvarNegocio(novo))}
        />
      </div>
    </div>
  )
}

interface PropsEntrada {
  pergunta: Pergunta
  valor: ValorResposta
  negocio: Negocio
  aoSalvar: (valor: ValorResposta) => void
  aoSalvarNegocio: (valor: string | null) => void
}

function Entrada({ pergunta, valor, negocio, aoSalvar, aoSalvarNegocio }: PropsEntrada) {
  switch (pergunta.tipo) {
    case 'texto_curto':
    case 'texto_longo':
      return <Texto longo={pergunta.tipo === 'texto_longo'} inicial={typeof valor === 'string' ? valor : ''} aoSalvar={(t) => aoSalvar(t)} />
    case 'opcao':
      return <Opcoes itens={pergunta.opcoes.itens ?? []} selecionado={typeof valor === 'string' ? valor : null} aoEscolher={(v) => aoSalvar(v)} />
    case 'multipla': {
      const atuais = Array.isArray(valor) ? (valor as string[]) : []
      return (
        <div className="flex flex-wrap gap-2">
          {(pergunta.opcoes.itens ?? []).map((item) => {
            const marcado = atuais.includes(item.valor)
            return (
              <button
                key={item.valor}
                type="button"
                onClick={() => aoSalvar(marcado ? atuais.filter((v) => v !== item.valor) : [...atuais, item.valor])}
                className={`rounded-full border px-3 py-1 text-sm ${marcado ? 'border-accent bg-accent/15' : 'border-border hover:border-accent'}`}
              >
                {item.rotulo}
              </button>
            )
          })}
        </div>
      )
    }
    case 'sim_nao':
      return <SimNao valor={typeof valor === 'boolean' ? valor : null} aoEscolher={(v) => aoSalvar(v)} />
    case 'lista':
      return <Lista campos={pergunta.opcoes.campos ?? []} inicial={Array.isArray(valor) ? (valor as Record<string, unknown>[]) : []} aoSalvar={(itens) => aoSalvar(itens)} />
    case 'negocio': {
      const campo = pergunta.opcoes.campo
      if (!campo) return null
      const atual = negocio[campo] ?? ''
      if (campo === 'modo_operacao') return <Opcoes itens={MODOS} selecionado={atual} aoEscolher={(v) => aoSalvarNegocio(v)} />
      if (campo === 'nicho') {
        return <Opcoes itens={[...NICHOS, { valor: '', rotulo: 'Outro' }]} selecionado={atual} aoEscolher={(v) => aoSalvarNegocio(v || null)} />
      }
      return <Texto longo={false} inicial={atual} aoSalvar={(t) => aoSalvarNegocio(t.trim() || null)} />
    }
    default:
      return null
  }
}

function Texto({ longo, inicial, aoSalvar }: { longo: boolean; inicial: string; aoSalvar: (texto: string) => void }) {
  const [texto, setTexto] = useState(inicial)
  const [salvo, setSalvo] = useState(inicial)
  const sair = () => {
    if (texto === salvo) return
    setSalvo(texto)
    aoSalvar(texto)
  }
  return longo ? (
    <textarea value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={sair} rows={4} className={CLASSE_ENTRADA} />
  ) : (
    <input value={texto} onChange={(e) => setTexto(e.target.value)} onBlur={sair} className={CLASSE_ENTRADA} />
  )
}

function Opcoes({ itens, selecionado, aoEscolher }: { itens: { valor: string; rotulo: string }[]; selecionado: string | null; aoEscolher: (valor: string) => void }) {
  return (
    <div className="space-y-2">
      {itens.map((item) => (
        <label key={item.valor || 'vazio'} className="flex cursor-pointer items-start gap-2 text-sm">
          <input type="radio" checked={selecionado === item.valor} onChange={() => aoEscolher(item.valor)} className="mt-1 accent-[var(--color-accent)]" />
          <span>{item.rotulo}</span>
        </label>
      ))}
    </div>
  )
}

function SimNao({ valor, aoEscolher }: { valor: boolean | null; aoEscolher: (valor: boolean) => void }) {
  return (
    <div className="flex gap-2">
      {[
        { v: true, rotulo: 'Sim' },
        { v: false, rotulo: 'Não' },
      ].map(({ v, rotulo }) => (
        <button
          key={rotulo}
          type="button"
          onClick={() => aoEscolher(v)}
          className={`rounded-lg border px-4 py-1 text-sm ${valor === v ? 'border-accent bg-accent/15' : 'border-border hover:border-accent'}`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  )
}

/** Registros repetidos (perfis, provas, casos): salva a lista inteira ao sair de um campo. */
function Lista({ campos, inicial, aoSalvar: salvarTudo }: { campos: CampoLista[]; inicial: Record<string, unknown>[]; aoSalvar: (itens: Record<string, unknown>[]) => void }) {
  const [itens, setItens] = useState(inicial)
  // Registros ainda vazios ficam só na tela
  const aoSalvar = (lista: Record<string, unknown>[]) =>
    salvarTudo(lista.filter((item) => Object.values(item).some((v) => v !== null && v !== undefined && v !== '')))

  const alterar = (indice: number, chave: string, valor: unknown, salvarJa = false) => {
    const novos = itens.map((item, i) => (i === indice ? { ...item, [chave]: valor } : item))
    setItens(novos)
    if (salvarJa) aoSalvar(novos)
  }
  const remover = (indice: number) => {
    const novos = itens.filter((_, i) => i !== indice)
    setItens(novos)
    aoSalvar(novos)
  }

  return (
    <div className="space-y-4">
      {itens.map((item, indice) => (
        <div key={indice} className="rounded-xl border border-border bg-surface-2 p-4">
          <div className="space-y-3">
            {campos.map((campo) => (
              <label key={campo.chave} className="block">
                <span className="mb-1 block text-xs text-text-muted">{campo.rotulo}</span>
                {campo.tipo === 'opcao' ? (
                  <select
                    value={(item[campo.chave] as string) ?? ''}
                    onChange={(e) => alterar(indice, campo.chave, e.target.value || null, true)}
                    className={CLASSE_ENTRADA}
                  >
                    <option value="">Escolha…</option>
                    {(campo.itens ?? []).map((opcao) => (
                      <option key={opcao.valor} value={opcao.valor}>
                        {opcao.rotulo}
                      </option>
                    ))}
                  </select>
                ) : campo.tipo === 'sim_nao' ? (
                  <SimNao valor={typeof item[campo.chave] === 'boolean' ? (item[campo.chave] as boolean) : null} aoEscolher={(v) => alterar(indice, campo.chave, v, true)} />
                ) : campo.tipo === 'texto_longo' ? (
                  <textarea
                    value={(item[campo.chave] as string) ?? ''}
                    onChange={(e) => alterar(indice, campo.chave, e.target.value)}
                    onBlur={() => aoSalvar(itens)}
                    rows={2}
                    className={CLASSE_ENTRADA}
                  />
                ) : (
                  <input
                    value={(item[campo.chave] as string) ?? ''}
                    onChange={(e) => alterar(indice, campo.chave, e.target.value)}
                    onBlur={() => aoSalvar(itens)}
                    className={CLASSE_ENTRADA}
                  />
                )}
              </label>
            ))}
          </div>
          <button type="button" onClick={() => remover(indice)} className="mt-3 text-xs text-text-muted hover:text-danger">
            Remover
          </button>
        </div>
      ))}
      <button type="button" onClick={() => setItens([...itens, {}])} className="rounded-lg border border-dashed border-border px-4 py-2 text-sm hover:border-accent">
        + Adicionar
      </button>
    </div>
  )
}
