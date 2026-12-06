import { useState, type FormEvent } from 'react'

import { supabase } from '../../lib/supabase'
import { Botao } from '../ui/Botao'
import { Campo } from '../ui/Campo'
import { Cartao } from '../ui/Cartao'

/** Nichos com base de conhecimento pronta (os demais entram como "outro" até terem a sua). */
const NICHOS = [
  { valor: 'escola-idiomas', rotulo: 'Escola de idiomas' },
  { valor: 'odonto-estetica', rotulo: 'Odontologia e estética' },
  { valor: '', rotulo: 'Outro' },
]

/** Primeiro acesso: cria a conta (com o usuário como admin) e o primeiro negócio. */
export function CriarConta({ aoCriar }: { aoCriar: () => void }) {
  const [nomeNegocio, setNomeNegocio] = useState('')
  const [nicho, setNicho] = useState('escola-idiomas')
  const [cidade, setCidade] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setEnviando(true)
    setErro(null)
    const nome = nomeNegocio.trim()
    // No MVP a conta tem um negócio só: a conta leva o mesmo nome
    const { error } = await supabase.rpc('criar_conta', {
      p_nome_conta: nome,
      p_nome_negocio: nome,
      p_nicho: nicho || null,
      p_cidade: cidade.trim() || null,
    })
    setEnviando(false)
    if (error) setErro(error.message)
    else aoCriar()
  }

  return (
    <Cartao titulo="Cadastre o seu negócio" subtitulo="Depois vem a anamnese: as perguntas que montam o mapa do negócio.">
      <form onSubmit={enviar} className="space-y-4">
        <Campo rotulo="Nome do negócio" name="negocio" value={nomeNegocio} onChange={(e) => setNomeNegocio(e.target.value)} required maxLength={120} />
        <label className="block">
          <span className="mb-1 block text-sm text-text-muted">Nicho</span>
          <select
            value={nicho}
            onChange={(e) => setNicho(e.target.value)}
            className="w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-text outline-none focus:border-accent"
          >
            {NICHOS.map((opcao) => (
              <option key={opcao.rotulo} value={opcao.valor}>
                {opcao.rotulo}
              </option>
            ))}
          </select>
        </label>
        <Campo rotulo="Cidade" name="cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} maxLength={120} placeholder="Ex.: Lençóis Paulista/SP" />

        {erro && <p className="text-sm text-danger">{erro}</p>}
        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Criando…' : 'Continuar'}
        </Botao>
      </form>
    </Cartao>
  )
}
