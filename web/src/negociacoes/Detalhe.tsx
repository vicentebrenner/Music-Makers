import { ArrowRightLeft, CalendarDays, CalendarPlus, CircleArrowRight, FileText, MessageCircle, Pencil, Trash2, UserRound, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { diaDoAno, diaEHora } from '../agenda/datas'
import type { Negociacao, PassagemDaNegociacao } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { reais } from '../caixa/dinheiro'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Informacoes } from '../componentes/Informacoes'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { linkDoWhatsApp } from '../publico/linkContato'
import { JanelaProposta } from '../show/Proposta'
import type { Etapa } from './etapas'
import { Mover } from './Mover'

type Props = { negociacao: Negociacao; aoEditar: () => void; aoMover: (etapa: Etapa) => void; aoMarcar: () => void; aoFechar: () => void }

export function DetalheNegociacao({ negociacao: n, aoEditar, aoMover, aoMarcar, aoFechar }: Props) {
  const { t, idioma } = usePreferencias()
  const { pode } = useBanda()
  const { dados: passagens, falhou } = useBusca<PassagemDaNegociacao[]>(`/negociacoes/${n.id}/etapas`)
  const [propondo, setPropondo] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const leve = `${estiloLeve} bg-aba !px-4`

  return (
    <Janela larga titulo={n.titulo} aoFechar={aoFechar}>
      <div className="grid gap-6">
        <div className="flex flex-wrap items-center gap-2">
          <Mover negociacao={n} aoMover={aoMover} className={leve}><ArrowRightLeft size={18} /> <span className="sr-only">{t.negociacoes.mover}: </span>{t.negociacoes.etapas[n.etapa]}{n.motivo && ` (${t.negociacoes.motivos[n.motivo].toLowerCase()})`}</Mover>
          {n.telefone && <a className={leve} href={linkDoWhatsApp(n.telefone)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>}
          <button className={leve} onClick={() => setPropondo(true)}><FileText size={18} /> {t.negociacoes.proposta}</button>
          <button className={leve} onClick={aoEditar}><Pencil size={18} /> {t.agenda.editar}</button>
          <button className={leve} onClick={() => setExcluindo(true)}><Trash2 size={18} /> {t.agenda.excluir}</button>
        </div>
        {n.etapa === 'FECHADO' && (n.eventoId
          ? <Link className={`${estiloBotao} w-fit`} to={`/agenda/${n.eventoId}`}><CalendarDays size={20} /> {t.negociacoes.verShow}</Link>
          : pode('agenda') && <button className={`${estiloBotao} w-fit`} onClick={aoMarcar}><CalendarPlus size={20} /> {t.negociacoes.criarShow}</button>)}
        <div className="[&_.bg-fundo]:bg-aba">
          <Informacoes
            className="max-sm:!grid-cols-1 sm:grid-cols-2"
            itens={[
              [UserRound, t.negociacoes.contratante, [n.contratante, n.telefone?.replace(' ', '\u00a0').replace('-', '\u2011')].filter(Boolean).join(' · ')],
              [CalendarDays, t.negociacoes.data, n.dia && `${diaDoAno(n.dia, idioma)}${n.ocupada ? ` · ${t.negociacoes.ocupada}` : ''}`],
              [Wallet, t.caixa.valor, n.valor !== null && reais(n.valor, idioma)],
              [CircleArrowRight, t.negociacoes.proximoPasso, [n.proximoPasso, n.proximoEm && diaDoAno(n.proximoEm, idioma)].filter(Boolean).join(' · ')],
            ]}
          />
        </div>
        {n.anotacoes && <section><h3 className="mb-1.5 text-lg">{t.negociacoes.anotacoes}</h3><p className="text-wrap break-words whitespace-pre-line">{n.anotacoes}</p></section>}
        {(passagens || !falhou) && (
          <section>
            <h3 className="mb-1.5 text-lg">{t.negociacoes.caminho}</h3>
            {!passagens && <Carregando quantos={1} className="*:!h-6" />}
            <ol className="grid gap-1.5">
              {passagens?.map((p) => (
                <li key={p.criadoEm} className="flex flex-wrap items-baseline gap-x-2 text-[15px]"><b className="text-base">{t.negociacoes.etapas[p.etapa]}</b><span className="text-suave">{[p.motivo && t.negociacoes.motivos[p.motivo], diaEHora(p.criadoEm, idioma), p.pessoa ?? t.historico.contaExcluida].filter(Boolean).join(' · ')}</span></li>
              ))}
            </ol>
          </section>
        )}
      </div>
      {propondo && <JanelaProposta negociacao={n} aoFechar={() => setPropondo(false)} />}
      {excluindo && <Excluir nome={n.titulo} texto={t.negociacoes.excluirTexto} caminho={`/negociacoes/${n.id}`} aoFechar={() => setExcluindo(false)} depois={aoFechar} />}
    </Janela>
  )
}
