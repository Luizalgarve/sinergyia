import type { Eu } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { Botao } from '../ui/Botao'

const MODOS: Record<string, string> = {
  organico: 'Só orgânico',
  organico_turbinar: 'Orgânico + Turbinar',
  gerenciador: 'Gerenciador de anúncios',
}

/** Tela inicial da etapa 1: mostra o negócio. A anamnese entra aqui na etapa 2. */
export function Inicio({ eu }: { eu: Eu }) {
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
        <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
          Você é superadmin: vê os negócios de todas as contas ({eu.negocios.length}).
        </p>
      )}

      <section className="mt-8 space-y-3">
        {eu.negocios.map((negocio) => (
          <article key={negocio.id} className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-lg font-medium">{negocio.nome}</h2>
            <p className="mt-1 text-sm text-text-muted">
              {[negocio.nicho, negocio.cidade, MODOS[negocio.modo_operacao]].filter(Boolean).join(' · ')}
            </p>
            <p className="mt-4 text-sm text-text-muted">Anamnese e mapa do negócio: etapa 2.</p>
          </article>
        ))}
      </section>
    </div>
  )
}
