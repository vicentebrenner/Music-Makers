import { CalendarDays } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { diaPorExtenso, hora, nomeDoEvento } from '../agenda/datas'
import type { Painel } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { reais } from '../caixa/dinheiro'
import { BotaoLink } from '../componentes/Botao'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Convites } from './Convites'

type BlocoProps = { cor: number; titulo: string; valor: ReactNode; children?: ReactNode; largo?: boolean; para?: string }

function Bloco({ cor, titulo, valor, children, largo, para }: BlocoProps) {
  const props = {
    className: `surge flex min-h-36 flex-col justify-between gap-5 rounded-[28px] p-5 sm:min-h-44 sm:rounded-[32px] sm:p-6 transition-[background-color,color,translate] duration-300 ${largo ? 'col-span-2' : ''}`,
    style: { background: `var(--s${cor})`, color: `var(--i${cor})`, '--n': cor } as CSSProperties,
  }
  const dentro = (
    <>
      <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{titulo}</h2>
      <div>
        <strong className="block text-[clamp(2rem,4.5vw,3.25rem)] leading-none font-[850] tracking-tight">{valor}</strong>
        {children && <p className="mt-2 text-wrap opacity-80">{children}</p>}
      </div>
    </>
  )
  return para ? <Link to={para} {...props} className={`${props.className} hover:-translate-y-1`}>{dentro}</Link> : <section {...props}>{dentro}</section>
}

export function Resumo() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { banda: atual } = useBanda()
  const { dados, falhou, recarrega } = useBusca<Painel>(atual ? `/painel?banda=${atual.banda.id}` : '/painel')
  const [hoje] = useState(() => new Date())
  const mes = new Intl.DateTimeFormat(idioma, { month: 'long' }).format(hoje)
  const { banda, proximo, caixa, repertorio, membros, vagasAbertas, candidaturas } = dados ?? {}

  return (
    <>
      <title>{`${t.painel.inicio} | Music Makers`}</title>
      <h1 className="text-[clamp(2.5rem,6vw,4.5rem)]">{t.painel.oi} {usuario?.nome.split(' ')[0]}!</h1>
      <p className="mt-3 mb-8 min-h-6 text-suave">
        {banda && [banda.nome, banda.generoMusical, [banda.cidade, banda.estado].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
        {dados && !banda && t.painel.semBanda}
      </p>
      {falhou && <Falha tentar={recarrega} />}
      <Convites />
      {!dados && !falhou && <Carregando />}
      {dados && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {proximo && (
            <Link to={`/agenda/${proximo.id}`} className="surge col-span-full flex flex-wrap items-end justify-between gap-x-6 gap-y-3 rounded-[28px] bg-destaque p-5 text-destaque-tinta sm:rounded-[32px] sm:p-6">
              <div>
                <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{t.painel.proximo}</h2>
                <strong className="mt-3 block text-[clamp(1.75rem,4vw,2.75rem)] leading-none font-[850] tracking-tight">{nomeDoEvento(proximo, t)}</strong>
                <p className="mt-2">
                  {diaPorExtenso(proximo.inicio, idioma)}, {hora(proximo.inicio, idioma)}
                  {proximo.local && ` · ${proximo.local}`}
                </p>
              </div>
              <b>{proximo.minhaResposta ? t.agenda.respostas[proximo.minhaResposta] : t.agenda.responda}</b>
            </Link>
          )}
          {banda && !proximo && (
            <div className="col-span-full">
              <Vazio Icone={CalendarDays} texto={t.painel.semCompromisso}><BotaoLink to="/agenda">{t.painel.abrirAgenda}</BotaoLink></Vazio>
            </div>
          )}
          {caixa && (
            <Bloco cor={2} largo para="/caixa" titulo={`${t.painel.saldo} ${mes}`} valor={reais(caixa.entradas - caixa.saidas, idioma)}>
              {t.painel.entrou} {reais(caixa.entradas, idioma)}, {t.painel.saiu} {reais(caixa.saidas, idioma)}
              {caixa.pendentes > 0 && `. ${t.painel.pendentes}: ${caixa.pendentes}`}
            </Bloco>
          )}
          {repertorio && (
            <Bloco cor={3} largo para="/repertorio" titulo={t.painel.prontas} valor={`${repertorio.prontas} / ${repertorio.novas + repertorio.emEstudo + repertorio.prontas}`}>
              {t.painel.emEstudo}: {repertorio.emEstudo}. {t.painel.novas}: {repertorio.novas}
            </Bloco>
          )}
          {membros != null && <Bloco cor={1} para="/membros" titulo={t.painel.membros} valor={membros} />}
          {vagasAbertas != null && <Bloco cor={4} para="/vagas?aba=banda" titulo={t.painel.vagas} valor={vagasAbertas} />}
          {candidaturas != null && (
            <Bloco cor={1} largo para={`/vagas?aba=${banda ? 'banda' : 'minhas'}`} titulo={banda ? t.painel.candidatos : t.painel.minhasCandidaturas} valor={candidaturas} />
          )}
          {banda && !proximo && !caixa && !repertorio && membros == null && <p className="col-span-full text-suave">{t.painel.nadaLiberado}</p>}
        </div>
      )}
    </>
  )
}
