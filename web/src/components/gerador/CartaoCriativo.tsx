import { useState, type ReactNode } from 'react'

import { mudarSituacao, SITUACOES, type Alerta, type CriativoLinha, type SituacaoCriativo } from '../../lib/gerador'
import { CLASSE_ENTRADA } from '../ui/estilos'

const COR_GRAVIDADE: Record<Alerta['gravidade'], string> = {
  bloqueio: 'border-danger/60 bg-danger/10',
  aviso: 'border-warning/50 bg-warning/10',
  info: 'border-border bg-surface-2',
}
const ROTULO_GRAVIDADE: Record<Alerta['gravidade'], string> = { bloqueio: 'Corrigir', aviso: 'Atenção', info: 'Lembrete' }

export function ListaAlertas({ alertas }: { alertas: Alerta[] }) {
  if (alertas.length === 0) return null
  const ordem = { bloqueio: 0, aviso: 1, info: 2 }
  return (
    <ul className="space-y-2">
      {[...alertas]
        .sort((a, b) => ordem[a.gravidade] - ordem[b.gravidade])
        .map((a, i) => (
          <li key={i} className={`rounded-lg border px-3 py-2 text-sm ${COR_GRAVIDADE[a.gravidade]}`}>
            <span className="font-medium">
              {ROTULO_GRAVIDADE[a.gravidade]} · {a.codigo}:
            </span>{' '}
            {a.regra}
            {a.trecho && <span className="mt-1 block text-xs text-text-muted">“{a.trecho}”</span>}
          </li>
        ))}
    </ul>
  )
}

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <h4 className="text-xs font-medium uppercase tracking-wide text-text-muted">{titulo}</h4>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  )
}

/** Um criativo: diagnóstico, peça pronta para produzir, lacunas e checagem (especificação 5.4). */
export function CartaoCriativo({ criativo, aoMudar }: { criativo: CriativoLinha; aoMudar: () => void }) {
  const c = criativo.conteudo
  const [aberto, setAberto] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const bloqueios = criativo.alertas.filter((a) => a.gravidade === 'bloqueio').length

  async function trocarSituacao(situacao: SituacaoCriativo) {
    setErro(null)
    try {
      await mudarSituacao(criativo.id, situacao)
      aoMudar()
    } catch (err) {
      setErro((err as Error).message)
    }
  }

  return (
    <article className={`rounded-2xl border bg-surface p-5 ${criativo.situacao === 'descartado' ? 'border-border opacity-60' : 'border-border'}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-text-muted">
            <span className="rounded bg-accent/20 px-1.5 py-0.5 font-semibold text-accent">{c.nivel}</span> {c.papel} · {c.formato} · {c.peca}
          </p>
          <h3 className="mt-2 text-lg font-medium">{c.headlines[0]}</h3>
          <p className="mt-1 text-sm text-text-muted">
            {c.perfil} · ângulo: {c.angulo}
          </p>
        </div>
        <select
          className={`${CLASSE_ENTRADA} w-auto text-sm`}
          value={criativo.situacao}
          onChange={(e) => trocarSituacao(e.target.value as SituacaoCriativo)}
          aria-label="Situação do criativo"
        >
          {SITUACOES.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.rotulo}
            </option>
          ))}
        </select>
      </header>
      {erro && <p className="mt-2 text-sm text-danger">{erro}</p>}

      {bloqueios > 0 && (
        <p className="mt-3 rounded-lg border border-danger/60 bg-danger/10 px-3 py-2 text-sm">
          {bloqueios} ponto(s) para corrigir antes de publicar. Veja a checagem abaixo.
        </p>
      )}

      <Secao titulo="Por que este criativo">
        <p>{c.motivo}</p>
        {c.cliche_evitado && <p className="mt-1 text-text-muted">Evita: {c.cliche_evitado}</p>}
      </Secao>

      <button type="button" onClick={() => setAberto((a) => !a)} className="mt-4 text-sm text-accent hover:underline">
        {aberto ? 'Esconder o roteiro' : 'Ver roteiro, legenda e checagem'}
      </button>

      {aberto && (
        <>
          <Secao titulo="Headlines (3 primeiros segundos)">
            <ol className="list-decimal space-y-1 pl-5">
              {c.headlines.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ol>
          </Secao>
          {c.lettering && <Secao titulo="Lettering">{c.lettering}</Secao>}

          {c.roteiro.length > 0 && (
            <Secao titulo="Roteiro">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                  <thead className="text-xs text-text-muted">
                    <tr>
                      <th className="border-b border-border py-1 pr-2">Tempo</th>
                      <th className="border-b border-border py-1 pr-2">Imagem</th>
                      <th className="border-b border-border py-1 pr-2">Fala</th>
                      <th className="border-b border-border py-1">Texto na tela</th>
                    </tr>
                  </thead>
                  <tbody>
                    {c.roteiro.map((cena, i) => (
                      <tr key={i} className="align-top">
                        <td className="border-b border-border py-2 pr-2 whitespace-nowrap text-text-muted">{cena.tempo}</td>
                        <td className="border-b border-border py-2 pr-2">{cena.imagem}</td>
                        <td className="border-b border-border py-2 pr-2">{cena.fala}</td>
                        <td className="border-b border-border py-2">{cena.texto_tela}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Secao>
          )}
          {c.layout_estatico && <Secao titulo="Layout">{<p className="whitespace-pre-wrap">{c.layout_estatico}</p>}</Secao>}
          <Secao titulo="Legenda">
            <p className="whitespace-pre-wrap rounded-lg bg-surface-2 p-3">{c.legenda}</p>
          </Secao>
          <Secao titulo="Chamada para ação">{c.chamada_para_acao}</Secao>
          {c.referencia_usada && <Secao titulo="Referência adaptada">{c.referencia_usada}</Secao>}

          {c.lacunas.length > 0 && (
            <Secao titulo="Dados reais que faltam">
              <ul className="list-disc space-y-1 pl-5">
                {c.lacunas.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </Secao>
          )}
          {c.fontes_a_conferir.length > 0 && (
            <Secao titulo="Fontes a conferir antes de publicar">
              <ul className="list-disc space-y-1 pl-5">
                {c.fontes_a_conferir.map((f, i) => (
                  <li key={i}>
                    {f.afirmacao} <span className="text-text-muted">({f.fonte_sugerida})</span>
                  </li>
                ))}
              </ul>
            </Secao>
          )}

          <Secao titulo="Teste da bolha">
            <p>
              Concorrente poderia postar: {c.teste_da_bolha.outro_poderia_postar ? 'sim ✘' : 'não ✔'} · Tema é o produto: {c.teste_da_bolha.tema_e_o_produto ? 'sim ✘' : 'não ✔'} · Salvaria ou
              compartilharia: {c.teste_da_bolha.salvaria_ou_compartilharia ? 'sim ✔' : 'não ✘'}
            </p>
            {c.teste_da_bolha.explicacao && <p className="mt-1 text-text-muted">{c.teste_da_bolha.explicacao}</p>}
          </Secao>

          <Secao titulo="Checagem automática">
            {criativo.alertas.length > 0 ? <ListaAlertas alertas={criativo.alertas} /> : <p className="text-text-muted">Nenhum alerta.</p>}
          </Secao>
          {c.conformidade.length > 0 && (
            <Secao titulo="Conformidade (checagem da IA)">
              <ul className="list-disc space-y-1 pl-5">
                {c.conformidade.map((r, i) => (
                  <li key={i}>
                    <span className="font-medium">{r.regra}:</span> {r.observacao}
                  </li>
                ))}
              </ul>
            </Secao>
          )}

          <Secao titulo="Produção">{c.producao}</Secao>
          {c.turbinar && <Secao titulo="Turbinar">{c.turbinar}</Secao>}
          <p className="mt-4 text-xs text-text-muted">A responsabilidade pela publicação é do anunciante e do responsável técnico.</p>
        </>
      )}
    </article>
  )
}
