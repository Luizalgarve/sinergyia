import { useState } from 'react'

import { apagarServico, atualizarServico, criarServico, type Servico } from '../../lib/anamnese'
import { CLASSE_ENTRADA } from '../ui/estilos'
import { Status, type EstadoSalvamento } from '../ui/Status'

interface Props {
  negocioId: string
  /** Saúde e estética: quem executa define a regra de publicidade, então os campos ficam à mostra */
  saude: boolean
  servicos: Servico[]
  aoMudar: (servicos: Servico[]) => void
}

const CAMPOS_PROFISSIONAL: { chave: 'profissao' | 'conselho' | 'responsavel_tecnico' | 'registro'; rotulo: string }[] = [
  { chave: 'profissao', rotulo: 'Quem executa (profissão)' },
  { chave: 'conselho', rotulo: 'Conselho (ex.: CRO, CRBM)' },
  { chave: 'responsavel_tecnico', rotulo: 'Responsável técnico' },
  { chave: 'registro', rotulo: 'Número de registro' },
]

export function ServicosEditor({ negocioId, saude, servicos, aoMudar }: Props) {
  const [novo, setNovo] = useState('')
  const [estado, setEstado] = useState<EstadoSalvamento>('parado')
  const [erro, setErro] = useState<string | null>(null)

  async function executar(acao: () => Promise<void>) {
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

  const adicionar = () =>
    executar(async () => {
      const nome = novo.trim()
      if (!nome) return
      const criado = await criarServico(negocioId, nome, servicos.length)
      aoMudar([...servicos, criado])
      setNovo('')
    })

  const alterarLocal = (id: string, campos: Partial<Servico>) => aoMudar(servicos.map((s) => (s.id === id ? { ...s, ...campos } : s)))

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Status estado={estado} erro={erro} />
      </div>
      {servicos.map((servico) => (
        <div key={servico.id} className="rounded-xl border border-border bg-surface-2 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs text-text-muted">Nome</span>
              <input
                value={servico.nome}
                onChange={(e) => alterarLocal(servico.id, { nome: e.target.value })}
                onBlur={(e) => e.target.value.trim() && executar(() => atualizarServico(servico.id, { nome: e.target.value.trim() }))}
                className={CLASSE_ENTRADA}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-xs text-text-muted">Descrição (horários, duração, o que inclui)</span>
              <textarea
                value={servico.descricao ?? ''}
                rows={2}
                onChange={(e) => alterarLocal(servico.id, { descricao: e.target.value })}
                onBlur={(e) => executar(() => atualizarServico(servico.id, { descricao: e.target.value.trim() || null }))}
                className={CLASSE_ENTRADA}
              />
            </label>
            {saude &&
              CAMPOS_PROFISSIONAL.map((campo) => (
                <label key={campo.chave} className="block">
                  <span className="mb-1 block text-xs text-text-muted">{campo.rotulo}</span>
                  <input
                    value={servico[campo.chave] ?? ''}
                    onChange={(e) => alterarLocal(servico.id, { [campo.chave]: e.target.value })}
                    onBlur={(e) => executar(() => atualizarServico(servico.id, { [campo.chave]: e.target.value.trim() || null }))}
                    className={CLASSE_ENTRADA}
                  />
                </label>
              ))}
          </div>
          <button
            type="button"
            onClick={() =>
              executar(async () => {
                await apagarServico(servico.id)
                aoMudar(servicos.filter((s) => s.id !== servico.id))
              })
            }
            className="mt-3 text-xs text-text-muted hover:text-danger"
          >
            Remover
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        <input
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void adicionar()}
          placeholder="Ex.: Turma 2x por semana"
          className={CLASSE_ENTRADA}
        />
        <button type="button" onClick={() => void adicionar()} className="shrink-0 rounded-lg border border-border px-4 text-sm hover:border-accent">
          Adicionar
        </button>
      </div>
    </div>
  )
}
