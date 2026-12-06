import { useState } from 'react'

import { Anamnese } from './components/anamnese/Anamnese'
import { AuthScreen } from './components/auth/AuthScreen'
import { PerguntasEditor } from './components/base/PerguntasEditor'
import { CriarConta } from './components/conta/CriarConta'
import { Inicio } from './components/conta/Inicio'
import { Gerador } from './components/gerador/Gerador'
import { Mapa } from './components/mapa/Mapa'
import { Referencias } from './components/referencias/Referencias'
import { Botao } from './components/ui/Botao'
import { Cartao } from './components/ui/Cartao'
import { useAuth } from './hooks/useAuth'
import { useEu } from './hooks/useEu'
import type { Negocio } from './lib/api'

type Tela =
  | { nome: 'inicio' }
  | { nome: 'anamnese'; negocio: Negocio }
  | { nome: 'mapa'; negocio: Negocio }
  | { nome: 'perguntas' }
  | { nome: 'gerador'; negocio: Negocio }
  | { nome: 'referencias'; negocio: Negocio; voltarPara: 'inicio' | 'gerador' }

export default function App() {
  const { session, carregando } = useAuth()
  const { eu, erro, carregando: carregandoEu, recarregar } = useEu(Boolean(session))
  const [tela, setTela] = useState<Tela>({ nome: 'inicio' })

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
  if (!eu) return null

  // Primeiro acesso: ainda sem conta (o superadmin não precisa de uma)
  if (eu.contas.length === 0 && !eu.ehSuperadmin) {
    return <CriarConta aoCriar={recarregar} />
  }

  const voltar = () => {
    setTela({ nome: 'inicio' })
    recarregar()
  }

  switch (tela.nome) {
    case 'anamnese':
      return (
        <Anamnese
          negocio={tela.negocio}
          aoVoltar={voltar}
          aoAbrirMapa={() => setTela({ nome: 'mapa', negocio: tela.negocio })}
          aoMudarNegocio={(negocio) => setTela({ nome: 'anamnese', negocio })}
        />
      )
    case 'mapa':
      return <Mapa negocio={tela.negocio} aoVoltar={voltar} aoEditar={() => setTela({ nome: 'anamnese', negocio: tela.negocio })} />
    case 'gerador':
      return (
        <Gerador
          negocio={tela.negocio}
          aoVoltar={voltar}
          aoAbrirMapa={() => setTela({ nome: 'mapa', negocio: tela.negocio })}
          aoAbrirReferencias={() => setTela({ nome: 'referencias', negocio: tela.negocio, voltarPara: 'gerador' })}
        />
      )
    case 'referencias':
      return (
        <Referencias
          negocio={tela.negocio}
          aoVoltar={tela.voltarPara === 'gerador' ? () => setTela({ nome: 'gerador', negocio: tela.negocio }) : voltar}
        />
      )
    case 'perguntas':
      return eu.ehSuperadmin ? <PerguntasEditor aoVoltar={voltar} /> : null
    default:
      return (
        <Inicio
          eu={eu}
          aoAbrirAnamnese={(negocio) => setTela({ nome: 'anamnese', negocio })}
          aoAbrirMapa={(negocio) => setTela({ nome: 'mapa', negocio })}
          aoAbrirGerador={(negocio) => setTela({ nome: 'gerador', negocio })}
          aoAbrirReferencias={(negocio) => setTela({ nome: 'referencias', negocio, voltarPara: 'inicio' })}
          aoAbrirPerguntas={() => setTela({ nome: 'perguntas' })}
        />
      )
  }
}
