import { useCallback, useEffect, useState } from 'react'

import { chamarApi, type Eu } from '../lib/api'

/** Dados do usuário logado (perfil, contas e negócios), lidos pela API sob a RLS. */
export function useEu(ativo: boolean) {
  const [eu, setEu] = useState<Eu | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  // Cada recarga pedida pela tela incrementa a versão e refaz a busca
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    if (!ativo) return
    let cancelado = false
    chamarApi<Eu>('/eu')
      .then((dados) => {
        if (cancelado) return
        setEu(dados)
        setErro(null)
      })
      .catch((err: Error) => {
        if (!cancelado) setErro(err.message)
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })
    return () => {
      cancelado = true
    }
  }, [ativo, versao])

  const recarregar = useCallback(() => {
    setCarregando(true)
    setVersao((v) => v + 1)
  }, [])

  // Sem sessão, nada do usuário anterior fica visível
  return { eu: ativo ? eu : null, erro: ativo ? erro : null, carregando, recarregar }
}
