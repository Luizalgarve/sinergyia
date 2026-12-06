export type EstadoSalvamento = 'parado' | 'salvando' | 'salvo' | 'erro'

/** Indicador discreto do salvamento automático de um campo. */
export function Status({ estado, erro }: { estado: EstadoSalvamento; erro?: string | null }) {
  if (estado === 'salvando') return <span className="text-xs text-text-muted">Salvando…</span>
  if (estado === 'salvo') return <span className="text-xs text-accent">Salvo</span>
  if (estado === 'erro') return <span className="text-xs text-danger">{erro ?? 'Não foi possível salvar.'}</span>
  return null
}
