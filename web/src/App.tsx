import { AuthScreen } from './components/auth/AuthScreen'
import { CriarConta } from './components/conta/CriarConta'
import { Inicio } from './components/conta/Inicio'
import { Cartao } from './components/ui/Cartao'
import { Botao } from './components/ui/Botao'
import { useAuth } from './hooks/useAuth'
import { useEu } from './hooks/useEu'

export default function App() {
  const { session, carregando } = useAuth()
  const { eu, erro, carregando: carregandoEu, recarregar } = useEu(Boolean(session))

  if (carregando || (session && !eu && !erro)) {
    return <p className="p-6 text-text-muted">Carregando…</p>
  }
  if (!session) return <AuthScreen />

  if (erro) {
    return (
      <Cartao titulo="Não foi possível carregar" subtitulo={erro}>
        <Botao onClick={recarregar} disabled={carregandoEu}>
          Tentar de novo
        </Botao>
      </Cartao>
    )
  }

  // Primeiro acesso: ainda sem conta (o superadmin não precisa de uma)
  if (eu && eu.contas.length === 0 && !eu.ehSuperadmin) {
    return <CriarConta aoCriar={recarregar} />
  }

  return eu ? <Inicio eu={eu} /> : null
}
