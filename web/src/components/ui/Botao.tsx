import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primario' | 'texto'
}

export function Botao({ variante = 'primario', className = '', ...resto }: Props) {
  const estilo =
    variante === 'primario'
      ? 'w-full rounded-lg bg-accent px-4 py-2 font-medium text-bg hover:bg-accent-dim hover:text-text disabled:opacity-50'
      : 'text-sm text-text-muted underline-offset-4 hover:text-text hover:underline disabled:opacity-50'
  return <button {...resto} className={`${estilo} ${className}`} />
}
