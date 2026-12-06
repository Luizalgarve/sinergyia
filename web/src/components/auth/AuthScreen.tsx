import { useState, type FormEvent } from 'react'

import { supabase } from '../../lib/supabase'
import { Botao } from '../ui/Botao'
import { Campo } from '../ui/Campo'
import { Cartao } from '../ui/Cartao'

type Modo = 'entrar' | 'cadastrar' | 'recuperar'

const TITULOS: Record<Modo, { titulo: string; subtitulo: string; botao: string }> = {
  entrar: { titulo: 'Entrar', subtitulo: 'Acesse a sua conta.', botao: 'Entrar' },
  cadastrar: { titulo: 'Criar acesso', subtitulo: 'Comece pelo seu nome, e-mail e uma senha.', botao: 'Criar acesso' },
  recuperar: { titulo: 'Recuperar senha', subtitulo: 'Enviamos um link para o seu e-mail.', botao: 'Enviar link' },
}

export function AuthScreen() {
  const [modo, setModo] = useState<Modo>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  function trocarModo(novo: Modo) {
    setModo(novo)
    setErro(null)
    setAviso(null)
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErro(null)
    setAviso(null)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
        if (error) throw new Error('E-mail ou senha incorretos.')
      } else if (modo === 'cadastrar') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password: senha,
          options: { data: { nome: nome.trim() } },
        })
        if (error) throw error
        // Com confirmação de e-mail ligada, a sessão só existe depois do clique no link
        if (!data.session) setAviso('Enviamos um link de confirmação para o seu e-mail.')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        if (error) throw error
        setAviso('Se o e-mail estiver cadastrado, o link chega em alguns minutos.')
      }
    } catch (err) {
      setErro((err as Error).message)
    } finally {
      setEnviando(false)
    }
  }

  const textos = TITULOS[modo]

  return (
    <Cartao titulo={textos.titulo} subtitulo={textos.subtitulo}>
      <form onSubmit={enviar} className="space-y-4">
        {modo === 'cadastrar' && (
          <Campo rotulo="Seu nome" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={120} autoComplete="name" />
        )}
        <Campo rotulo="E-mail" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        {modo !== 'recuperar' && (
          <Campo
            rotulo="Senha"
            name="senha"
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
            minLength={8}
            autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
            ajuda={modo === 'cadastrar' ? 'Mínimo de 8 caracteres.' : undefined}
          />
        )}

        {erro && <p className="text-sm text-danger">{erro}</p>}
        {aviso && <p className="text-sm text-accent">{aviso}</p>}

        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Aguarde…' : textos.botao}
        </Botao>
      </form>

      <div className="mt-6 flex flex-wrap justify-between gap-2">
        {modo !== 'entrar' && <Botao variante="texto" onClick={() => trocarModo('entrar')}>Já tenho acesso</Botao>}
        {modo !== 'cadastrar' && <Botao variante="texto" onClick={() => trocarModo('cadastrar')}>Criar acesso</Botao>}
        {modo !== 'recuperar' && <Botao variante="texto" onClick={() => trocarModo('recuperar')}>Esqueci a senha</Botao>}
      </div>
    </Cartao>
  )
}
