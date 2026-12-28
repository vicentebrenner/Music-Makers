import { CalendarDays, Music, UserPlus } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { diaPorExtenso, hora, nomeDoEvento } from '../agenda/datas'
import { Presenca } from '../agenda/Presenca'
import type { Painel } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { reais, reaisCurto } from '../caixa/dinheiro'
import { BotaoLink } from '../componentes/Botao'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Opcao } from '../componentes/Opcao'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Convites } from './Convites'

type BlocoProps = { cor: number; titulo: string; valor: ReactNode; children?: ReactNode; largo?: boolean; para?: string }

function Bloco({ cor, titulo, valor, children, largo, para }: BlocoProps) {
  const props = {
    className: `surge flex min-h-36 flex-col justify-between gap-5 rounded-[28px] p-5 flex-1 sm:min-h-44 sm:rounded-[32px] sm:p-6 transition-[background-color,color,filter] duration-300 ${largo ? 'basis-72' : 'basis-36'}`,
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
  return para ? <Link to={para} {...props} className={`${props.className} hover:brightness-95 dark:hover:brightness-125`}>{dentro}</Link> : <section {...props}>{dentro}</section>
}

export function Resumo() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { banda: atual } = useBanda()
  const { dados, falhou, recarrega } = useBusca<Painel>(atual ? `/painel?banda=${atual.banda.id}` : '/painel')
  const [hoje] = useState(() => new Date())
  const mes = new Intl.DateTimeFormat(idioma, { month: 'long' }).format(hoje)
  const { banda, proximo, caixa, repertorio, membros, vagasAbertas, candidaturas } = dados ?? {}
  const musicas = repertorio ? repertorio.novas + repertorio.emEstudo + repertorio.prontas : -1

  const pessoas = membros != null && <Bloco cor={1} para="/banda" titulo={t.painel.membros} valor={membros} />
  // Sem vagas nem candidatos, sobe para a linha de cima em vez de ocupar uma inteira
  const sozinho = !vagasAbertas && !candidaturas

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
        <div className="grid grid-cols-1 gap-3">
          {proximo && (
            <section className="surge flex flex-wrap items-end justify-between gap-x-6 gap-y-3 rounded-[28px] bg-destaque p-5 text-destaque-tinta sm:rounded-[32px] sm:p-6">
              <div>
                <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{t.painel.proximo}</h2>
                <strong className="mt-3 block text-[clamp(1.75rem,4vw,2.75rem)] leading-none font-[850] tracking-tight"><Link className="hover:underline" to={`/agenda/${proximo.id}`}>{nomeDoEvento(proximo, t)}</Link></strong>
                <p className="mt-2">
                  {diaPorExtenso(proximo.inicio, idioma)}, {hora(proximo.inicio, idioma)}
                  {proximo.local && ` · ${proximo.local}`}
                </p>
              </div>
              <div className="max-sm:w-full">
                <p className="mb-2 font-semibold">{t.agenda.responda}</p>
                <Presenca evento={proximo} className="bg-black/25 [&_[aria-pressed=true]]:!bg-white [&_[aria-pressed=true]]:!text-destaque" />
              </div>
            </section>
          )}
          {banda && !proximo && (
            <Vazio Icone={CalendarDays} texto={t.painel.semCompromisso}><BotaoLink to="/agenda">{t.painel.abrirAgenda}</BotaoLink></Vazio>
          )}
          {atual?.gestor && (musicas === 0 || membros === 1) && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {musicas === 0 && <Opcao Icone={Music} nome={t.painel.primeiraMusica} texto={t.painel.primeiraMusicaTexto} para="/repertorio" />}
              {membros === 1 && <Opcao Icone={UserPlus} nome={t.painel.chameBanda} texto={t.painel.chameBandaTexto} para="/banda" />}
            </div>
          )}
          <div className="flex flex-wrap gap-3 empty:hidden">
            {caixa && (
              <Bloco cor={2} largo para="/caixa" titulo={`${t.painel.saldo} ${mes}`} valor={reaisCurto(caixa.entradas - caixa.saidas, idioma)}>
                {t.painel.entrou} {reais(caixa.entradas, idioma)}, {t.painel.saiu} {reais(caixa.saidas, idioma)}
                {caixa.pendentes > 0 && `. ${t.painel.pendentes}: ${caixa.pendentes}`}
              </Bloco>
            )}
            {repertorio && musicas > 0 && (
              <Bloco cor={3} largo para="/repertorio" titulo={t.painel.prontas} valor={`${repertorio.prontas} / ${musicas}`}>
                {t.painel.emEstudo}: {repertorio.emEstudo}. {t.painel.novas}: {repertorio.novas}
              </Bloco>
            )}
            {sozinho && pessoas}
          </div>
          <div className="flex flex-wrap gap-3 empty:hidden">
            {!sozinho && pessoas}
            {Boolean(vagasAbertas) && <Bloco cor={4} para="/vagas?aba=banda" titulo={t.painel.vagas} valor={vagasAbertas} />}
            {Boolean(candidaturas) && (
              <Bloco cor={1} para={`/vagas?aba=${banda ? 'banda' : 'minhas'}`} titulo={banda ? t.painel.candidatos : t.painel.minhasCandidaturas} valor={candidaturas} />
            )}
          </div>
          {banda && !proximo && !caixa && !repertorio && membros == null && <p className="text-suave">{t.painel.nadaLiberado}</p>}
        </div>
      )}
    </>
  )
}
