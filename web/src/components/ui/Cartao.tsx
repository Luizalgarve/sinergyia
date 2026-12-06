import type { ReactNode } from 'react'

export function Cartao({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <h1 className="text-xl font-semibold">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-text-muted">{subtitulo}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}
