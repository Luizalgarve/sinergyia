import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string
  ajuda?: string
}

export function Campo({ rotulo, ajuda, id, ...resto }: Props) {
  const idCampo = id ?? resto.name
  return (
    <label htmlFor={idCampo} className="block">
      <span className="mb-1 block text-sm text-text-muted">{rotulo}</span>
      <input
        id={idCampo}
        {...resto}
        className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-text outline-none focus:border-accent"
      />
      {ajuda && <span className="mt-1 block text-xs text-text-muted">{ajuda}</span>}
    </label>
  )
}
