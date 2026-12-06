import type { Eu, Negocio } from '../../lib/api'
import { MODOS, NICHOS } from '../../lib/anamnese'
import { supabase } from '../../lib/supabase'
import { Botao } from '../ui/Botao'

const ROTULOS: Record<string, string> = Object.fromEntries(
  [...NICHOS, ...MODOS.map((m) => ({ ...m, rotulo: m.rotulo.split(':')[0] }))].map((i) => [i.valor, i.rotulo]),
)

interface Props {
  eu: Eu
  aoAbrirAnamnese: (negocio: Negocio) => void
  aoAbrirMapa: (negocio: Negocio) => void
  aoAbrirGerador: (negocio: Negocio) => void
  aoAbrirReferencias: (negocio: Negocio) => void
  aoAbrirPerguntas: () => void
}

export function Inicio({ eu, aoAbrirAnamnese, aoAbrirMapa, aoAbrirGerador, aoAbrirReferencias, aoAbrirPerguntas }: Props) {
  return (
    <div className="mx-auto max-w-3xl p-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-text-muted">Olá{eu.nome ? `, ${eu.nome}` : ''}</p>
          <h1 className="text-2xl font-semibold">Sinergyia</h1>
        </div>
        <Botao variante="texto" onClick={() => supabase.auth.signOut()}>
          Sair
        </Botao>
      </header>

      {eu.ehSuperadmin && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
          <span>Superadmin: você vê os negócios de todas as contas ({eu.negocios.length}).</span>
          <button type="button" onClick={aoAbrirPerguntas} className="text-accent hover:underline">
            Perguntas da anamnese →
          </button>
        </div>
      )}

      <section className="mt-8 space-y-3">
        {eu.negocios.map((negocio) => (
          <article key={negocio.id} className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-lg font-medium">{negocio.nome}</h2>
            <p className="mt-1 text-sm text-text-muted">
              {[negocio.nicho && (ROTULOS[negocio.nicho] ?? negocio.nicho), negocio.cidade, ROTULOS[negocio.modo_operacao]].filter(Boolean).join(' · ')}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={() => aoAbrirAnamnese(negocio)} className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-bg hover:bg-accent-dim hover:text-text">
                Anamnese
              </button>
              <button type="button" onClick={() => aoAbrirMapa(negocio)} className="rounded-lg border border-border px-4 py-2 text-sm hover:border-accent">
                Mapa do negócio
              </button>
              <button type="button" onClick={() => aoAbrirGerador(negocio)} className="rounded-lg border border-border px-4 py-2 text-sm hover:border-accent">
                Gerador
              </button>
              <button type="button" onClick={() => aoAbrirReferencias(negocio)} className="rounded-lg border border-border px-4 py-2 text-sm hover:border-accent">
                Referências
              </button>
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
