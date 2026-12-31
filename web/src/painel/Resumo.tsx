import { CalendarDays, CalendarPlus, ListMusic, Megaphone, Music, UserPlus, Wallet, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Cobrar } from '../agenda/Cobrar'
import { diaPorExtenso, nomeDoEvento } from '../agenda/datas'
import { Linha } from '../agenda/Linha'
import { MesaDeSom } from '../agenda/MesaDeSom'
import { Presenca } from '../agenda/Presenca'
import type { Painel } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { SemBanda } from '../banda/SemBanda'
import { reais, reaisCurto } from '../caixa/dinheiro'
import { useEscondido } from '../caixa/useEscondido'
import { BotaoLink } from '../componentes/Botao'
import { Carregando } from '../componentes/Carregando'
import { Etiqueta } from '../componentes/Etiqueta'
import { Falha } from '../componentes/Falha'
import { Opcao } from '../componentes/Opcao'
import { Palco } from '../componentes/Palco'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { ConvidaFeedback } from '../feedback/Feedback'
import { funcaoNoIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Canhoto } from './Canhoto'
import { Convites } from './Convites'

const estiloNumero = 'block text-[clamp(1.75rem,3.6vw,2.75rem)] leading-none font-extrabold tracking-tight'

export function Resumo() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { banda: atual, pode, escolhe } = useBanda()
  const { dados, falhou, recarrega } = useBusca<Painel>(atual ? `/painel?banda=${atual.banda.id}` : '/painel')
  const [agora] = useState(() => new Date())
  const saudacao = t.painel.saudacoes[agora.getHours() < 5 ? 2 : agora.getHours() < 12 ? 0 : agora.getHours() < 18 ? 1 : 2]
  const { banda, proximo, caixa, repertorio, membros, candidaturas, depois, meuCache, aReceber, semSetlist } = dados ?? {}
  const { esconde, olho } = useEscondido()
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

  // Só o que espera uma ação, e some quando está em dia
  const pede: { Icone: LucideIcon; nome: string; texto?: string; para: string }[] = [
    ...(aReceber ? [{ Icone: Wallet, nome: `${t.caixa.aReceber}: ${esconde(reais(aReceber, idioma))}`, texto: t.painel.venceu, para: '/caixa?pendentes=1' }] : []),
    ...(atual?.gestor && candidaturas ? [{ Icone: Megaphone, nome: `${candidaturas} ${candidaturas === 1 ? t.painel.candidato : t.painel.candidatos}`, texto: t.painel.esperando, para: '/vagas?aba=banda' }] : []),
    ...(musicas > 0 && semSetlist ? [{ Icone: ListMusic, nome: `${semSetlist.titulo ?? t.agenda.tipos.SHOW} ${t.painel.semSetlist}`, texto: diaPorExtenso(semSetlist.inicio, idioma), para: `/agenda/${semSetlist.id}` }] : []),
    ...(atual?.gestor && musicas === 0 ? [{ Icone: Music, nome: t.painel.primeiraMusica, texto: t.painel.primeiraMusicaTexto, para: '/repertorio?novo=1' }] : []),
    ...(atual?.gestor && membros === 1 ? [{ Icone: UserPlus, nome: t.painel.chameBanda, texto: t.painel.chameBandaTexto, para: '/banda' }] : []),
  ]

  return (
    <>
      <title>{`${t.painel.inicio} | Music Makers`}</title>
      {/* O nome da banda já está no menu, no alto ou ao lado */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="text-[clamp(2.25rem,5vw,3.75rem)]">{saudacao}, {usuario?.nome.split(' ')[0]}</h1>
        {atual && <Etiqueta className="bg-(--t-selo) text-(--t-selo-tinta)">{atual.gestor ? t.painel.gestao : atual.funcao ? funcaoNoIdioma(atual.funcao, idioma) : t.conta.tipos.MUSICO}</Etiqueta>}
      </div>
      {falhou && <Falha tentar={recarrega} />}
      <Convites />
      {!dados && !falhou && <Carregando />}
      {dados && (
        <div className="grid grid-cols-1 gap-3">
          {proximo && (
            <section className="surge grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_13.5rem]">
              <Palco foto={banda?.foto} estilo={banda?.generoMusical} className="flex min-h-92 flex-col justify-end gap-5 rounded-b-none p-5 max-md:min-h-105 max-md:pt-52 sm:p-7 md:justify-between md:rounded-l-xl md:rounded-r-none">
                <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{t.painel.proximo}</h2>
                <strong className="max-w-[12ch] text-[clamp(2.25rem,4.2vw,4.25rem)] leading-none font-extrabold tracking-tight break-words"><Link className="hover:underline" to={`/agenda/${proximo.id}`}>{nomeDoEvento(proximo, t)}</Link></strong>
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
          {!banda && <SemBanda escolhe={escolhe} />}
          {banda && !proximo && (
            <Vazio Icone={CalendarDays} texto={t.painel.semCompromisso}><BotaoLink to="/agenda">{t.painel.abrirAgenda}</BotaoLink></Vazio>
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
          <div className="mt-3 grid grid-cols-1 items-start gap-x-3 gap-y-6 lg:auto-cols-fr lg:grid-flow-col">
            {depois && depois.length > 0 && (
              <section>
                <h2 className="mb-3 text-2xl">{t.painel.depois}</h2>
                <ul className="divide-y divide-linha overflow-hidden rounded-xl bg-aba">{depois.map((e) => <Linha key={e.id} evento={e} />)}</ul>
              </section>
            )}
            <div className="grid grid-cols-1 gap-6 empty:hidden">
              {caixa && (
                <section>
                  <h2 className="mb-3 flex items-center justify-between text-2xl"><Link className="hover:underline" to="/caixa">{t.painel.saldo} {new Intl.DateTimeFormat(idioma, { month: 'long' }).format(agora)}</Link> {olho}</h2>
                  <div className="surge rounded-xl bg-aba p-5 sm:p-6">
                    <strong className={estiloNumero} title={esconde(reais(caixa.entradas - caixa.saidas, idioma))}>{esconde(reaisCurto(caixa.entradas - caixa.saidas, idioma))}</strong>
                    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
                      {([[t.painel.entrou, caixa.entradas], [t.painel.saiu, caixa.saidas]] as const).map(([nome, valor]) => (
                        <div key={nome}><dt className="text-[15px] text-suave">{nome}</dt><dd className="font-bold whitespace-nowrap">{esconde(reaisCurto(valor, idioma))}</dd></div>
                      ))}
                    </dl>
                  </div>
                </section>
              )}
              {musico && temCache && (
                <section>
                  <h2 className="mb-3 flex items-center justify-between text-2xl">{t.painel.meuCache} {!caixa && olho}</h2>
                  <dl className="surge flex flex-wrap gap-x-10 gap-y-4 rounded-xl bg-aba p-5 sm:p-6">
                    {([[t.caixa.aReceber, meuCache.aReceber], [`${t.painel.recebidoEm} ${agora.getFullYear()}`, meuCache.recebido]] as const).map(([nome, valor]) => (
                      <div key={nome}><dt className="text-[15px] text-suave">{nome}</dt><dd className={`mt-1 ${estiloNumero}`}>{esconde(reais(valor, idioma))}</dd></div>
                    ))}
                  </dl>
                </section>
              )}
              {pede.length > 0 && (
                <section>
                  <h2 className="mb-3 text-2xl">{t.painel.precisa}</h2>
                  <div className="grid grid-cols-1 gap-2">{pede.map((opcao) => <Opcao key={opcao.para} {...opcao} />)}</div>
                </section>
              )}
            </div>
          </div>
          {!banda && Boolean(candidaturas) && <Opcao Icone={Megaphone} nome={`${t.painel.minhasCandidaturas}: ${candidaturas}`} para="/vagas?aba=minhas" />}
          {banda && !proximo && !caixa && !repertorio && !temCache && <p className="text-suave">{t.painel.nadaLiberado}</p>}
          <ConvidaFeedback />
        </div>
      )}
    </>
  )
}
