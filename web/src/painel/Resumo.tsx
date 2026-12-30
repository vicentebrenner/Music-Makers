import { CalendarDays, CalendarPlus, ChevronRight, Music, UserPlus, Wallet, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Cobrar } from '../agenda/Cobrar'
import { hora, nomeDoEvento } from '../agenda/datas'
import { MesaDeSom } from '../agenda/MesaDeSom'
import { Presenca } from '../agenda/Presenca'
import type { Painel } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { SemBanda } from '../banda/SemBanda'
import { reais, reaisCurto } from '../caixa/dinheiro'
import { BotaoLink } from '../componentes/Botao'
import { Carregando } from '../componentes/Carregando'
import { DiaMes } from '../componentes/DiaMes'
import { Etiqueta } from '../componentes/Etiqueta'
import { Falha } from '../componentes/Falha'
import { Foto } from '../componentes/Foto'
import { Opcao } from '../componentes/Opcao'
import { Palco } from '../componentes/Palco'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Canhoto } from './Canhoto'
import { Convites } from './Convites'

function Bloco({ para, titulo, className = 'bg-aba', children }: { para: string; titulo: string; className?: string; children: ReactNode }) {
  return (
    <Link to={para} className={`surge flex min-w-0 flex-col gap-4 rounded-xl p-5 transition-[filter] hover:brightness-95 sm:p-6 dark:hover:brightness-125 ${className}`}>
      <h2 className="flex items-center justify-between text-base !leading-snug !font-semibold !tracking-normal">{titulo} <ChevronRight size={18} className="opacity-60" /></h2>
      {children}
    </Link>
  )
}

const estiloNumero = 'block text-[clamp(1.75rem,3.6vw,2.75rem)] leading-none font-extrabold tracking-tight'

export function Resumo() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { banda: atual, pode } = useBanda()
  const { dados, falhou, recarrega } = useBusca<Painel>(atual ? `/painel?banda=${atual.banda.id}` : '/painel')
  const [agora] = useState(() => new Date())
  const saudacao = t.painel.saudacoes[agora.getHours() < 12 ? 0 : agora.getHours() < 18 ? 1 : 2]
  const { banda, proximo, caixa, repertorio, membros, integrantes, vagas, candidaturas, depois, meuCache } = dados ?? {}
  const musicas = repertorio ? repertorio.novas + repertorio.emEstudo + repertorio.prontas : -1

  const atalhos: [boolean, string, LucideIcon, string][] = [
    [pode('agenda'), '/agenda?novo=1', CalendarPlus, t.painel.marcarEnsaio],
    [pode('financeiro'), '/caixa?novo=1', Wallet, t.painel.lancarCaixa],
    [pode('repertorio'), '/repertorio?novo=1', Music, t.painel.adicionarMusica],
  ]
  // O gestor já tem o financeiro e a agenda inteira à mão
  const musico = atual && !atual.gestor
  const temCache = meuCache && meuCache.aReceber + meuCache.recebido > 0
  const liberados = atual ? atalhos.filter(([libera]) => libera) : []

  return (
    <>
      <title>{`${t.painel.inicio} | Music Makers`}</title>
      <h1 className="text-[clamp(2.25rem,5vw,3.75rem)]">{saudacao}, {usuario?.nome.split(' ')[0]}</h1>
      <div className={`mt-3 mb-7 flex flex-wrap items-center gap-2 text-suave ${atual ? 'min-h-8' : ''}`}>
        {banda && atual && <>{banda.nome} <Etiqueta className="bg-(--t-selo) text-(--t-selo-tinta)">{atual.gestor ? t.painel.gestao : atual.funcao || t.conta.tipos.MUSICO}</Etiqueta></>}
      </div>
      {falhou && <Falha tentar={recarrega} />}
      <Convites />
      {!dados && !falhou && <Carregando />}
      {dados && (
        <div className="grid grid-cols-1 gap-3">
          {proximo && (
            <section className="surge grid md:grid-cols-[minmax(0,1fr)_13.5rem]">
              <Palco foto={banda?.foto} estilo={banda?.generoMusical} className="flex min-h-92 flex-col justify-end gap-5 rounded-b-none p-5 max-md:min-h-105 sm:p-7 md:justify-between md:rounded-l-xl md:rounded-r-none">
                <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{t.painel.proximo}</h2>
                <strong className="max-w-[12ch] text-[clamp(2.25rem,5vw,4.25rem)] leading-none font-extrabold tracking-tight break-words"><Link className="hover:underline" to={`/agenda/${proximo.id}`}>{nomeDoEvento(proximo, t)}</Link></strong>
                <div className="max-w-sm"><Presenca evento={proximo} className="bg-black/55 [&_[aria-pressed=true]]:!bg-white [&_[aria-pressed=true]]:!text-[#14161a]" /></div>
              </Palco>
              <Canhoto evento={proximo} />
            </section>
          )}
          {proximo?.pessoas && (
            <section className="surge rounded-xl bg-aba p-5 sm:p-6">
              <div className="mb-6 flex min-h-11 flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">{t.painel.quemVai}</h2><Cobrar evento={proximo} /></div>
              <MesaDeSom pessoas={proximo.pessoas} />
            </section>
          )}
          {!banda && <SemBanda />}
          {banda && !proximo && (
            <Vazio Icone={CalendarDays} texto={t.painel.semCompromisso}><BotaoLink to="/agenda">{t.painel.abrirAgenda}</BotaoLink></Vazio>
          )}
          {musico && depois && depois.length > 0 && (
            <section>
              <h2 className="mt-4 mb-3 text-2xl">{t.painel.depois}</h2>
              <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {depois.map((e) => (
                  <li key={e.id} className="surge min-w-0 rounded-xl bg-aba p-4 sm:p-5">
                    <div className="mb-4 flex items-center gap-4">
                      <DiaMes data={e.inicio} />
                      <div className="min-w-0">
                        <h3 className="text-xl leading-tight font-bold break-words"><Link className="hover:underline" to={`/agenda/${e.id}`}>{nomeDoEvento(e, t)}</Link></h3>
                        <p className="break-words text-suave">{hora(e.inicio, idioma)}{e.local && ` · ${e.local}`}</p>
                      </div>
                    </div>
                    <Presenca evento={e} className="bg-fundo" />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {musico && temCache && (
            <section className="surge rounded-xl bg-(--s2) p-5 text-(--i2) sm:p-6">
              <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{t.painel.meuCache}</h2>
              <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-4">
                {([[t.caixa.aReceber, meuCache.aReceber], [`${t.painel.recebidoEm} ${agora.getFullYear()}`, meuCache.recebido]] as const).map(([nome, valor]) => (
                  <div key={nome}><dt className="text-[15px] opacity-75">{nome}</dt><dd className={`mt-1 ${estiloNumero}`}>{reais(valor, idioma)}</dd></div>
                ))}
              </dl>
            </section>
          )}
          {atual?.gestor && (musicas === 0 || membros === 1) && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {musicas === 0 && <Opcao Icone={Music} nome={t.painel.primeiraMusica} texto={t.painel.primeiraMusicaTexto} para="/repertorio?novo=1" />}
              {membros === 1 && <Opcao Icone={UserPlus} nome={t.painel.chameBanda} texto={t.painel.chameBandaTexto} para="/banda" />}
            </div>
          )}
          {liberados.length > 0 && (
            <nav aria-label={t.painel.atalhos} className="grid auto-cols-fr grid-flow-col gap-3">
              {liberados.map(([, para, Icone, nome]) => (
                <Link key={para} to={para} className="flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-aba px-3 py-3 text-center font-bold transition-[filter] hover:brightness-95 max-sm:flex-col max-sm:gap-1.5 max-sm:text-[14px] max-sm:leading-tight dark:hover:brightness-125">
                  <Icone size={20} className="shrink-0" /> {nome}
                </Link>
              ))}
            </nav>
          )}
          <div className="grid grid-cols-1 gap-3 empty:hidden md:auto-cols-fr md:grid-flow-col">
            {caixa && (
              <Bloco para="/caixa" titulo={`${t.painel.saldo} ${new Intl.DateTimeFormat(idioma, { month: 'long' }).format(agora)}`} className="bg-(--s2) text-(--i2)">
                <strong className={estiloNumero} title={reais(caixa.entradas - caixa.saidas, idioma)}>{reaisCurto(caixa.entradas - caixa.saidas, idioma)}</strong>
                <dl className="mt-auto flex flex-wrap gap-x-6 gap-y-2">
                  {([[t.painel.entrou, reaisCurto(caixa.entradas, idioma)], [t.painel.saiu, reaisCurto(caixa.saidas, idioma)], [t.painel.pendentes, caixa.pendentes]] as const).map(([nome, valor]) => (
                    <div key={nome}><dt className="text-[15px] opacity-75">{nome}</dt><dd className="font-bold whitespace-nowrap">{valor}</dd></div>
                  ))}
                </dl>
              </Bloco>
            )}
            {repertorio && musicas > 0 && (
              <Bloco para="/repertorio" titulo={t.painel.prontas} className="bg-(--s3) text-(--i3)">
                <strong className={estiloNumero}>{repertorio.prontas} {t.agenda.de} {musicas}</strong>
                <div className="h-3 overflow-hidden rounded-full bg-tinta/15"><i className="block h-full rounded-full bg-entrada" style={{ width: `${(repertorio.prontas / musicas) * 100}%` }} /></div>
                <p className="mt-auto opacity-80">{t.painel.emEstudo}: {repertorio.emEstudo} · {t.painel.novas}: {repertorio.novas}</p>
              </Bloco>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 empty:hidden md:auto-cols-fr md:grid-flow-col">
            {integrantes && (
              <Bloco para="/banda" titulo={t.painel.membros}>
                <div className="flex items-center gap-3">
                  <span className="flex -space-x-2.5">{integrantes.slice(0, 4).map((p, i) => <Foto key={i} foto={p.foto} className="size-11 ring-3 ring-aba" />)}</span>
                  <b className="text-xl">{membros}</b>
                </div>
              </Bloco>
            )}
            {vagas && vagas.length > 0 && (
              <Bloco para="/vagas?aba=banda" titulo={t.painel.vagas}>
                <ul className="grid grid-cols-1 gap-1.5">
                  {vagas.slice(0, 3).map((v) => (
                    <li key={v.id} className="flex items-center justify-between gap-3">
                      <b className="min-w-0 truncate">{v.titulo}</b>
                      {v.pendentes > 0 && <Etiqueta className="bg-(--t-selo) text-(--t-selo-tinta)">{v.pendentes} {v.pendentes === 1 ? t.painel.candidato : t.painel.candidatos}</Etiqueta>}
                    </li>
                  ))}
                </ul>
              </Bloco>
            )}
            {!banda && Boolean(candidaturas) && <Bloco para="/vagas?aba=minhas" titulo={t.painel.minhasCandidaturas}><strong className={estiloNumero}>{candidaturas}</strong></Bloco>}
          </div>
          {banda && !proximo && !caixa && !repertorio && !temCache && <p className="text-suave">{t.painel.nadaLiberado}</p>}
        </div>
      )}
    </>
  )
}
