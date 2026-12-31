import { BellRing, CalendarDays, CalendarX2, Crown, Handshake, Megaphone, Users, X, type LucideIcon } from 'lucide-react'
import { createElement, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { api, tenta, type Aviso } from '../api/cliente'
import { Confirma } from '../componentes/Confirma'
import { Foto } from '../componentes/Foto'
import { Janela } from '../componentes/Janela'
import { Simbolo } from '../componentes/Logo'
import { useSessao } from '../conta/contexto'
import { OferecaNotificacoes } from '../painel/Notificacoes'
import { suporta } from '../painel/push'
import { usePreferencias } from '../preferencias/contexto'
import type { Idioma } from '../preferencias/contexto'
import { Responde } from './Responde'
import { data, destino, texto } from './texto'
import { tiraAvisos } from './useAvisos'

function haQuanto(criadoEm: string, idioma: Idioma) {
  const minutos = Math.round((Date.parse(criadoEm) - Date.now()) / 60_000)
  const formato = new Intl.RelativeTimeFormat(idioma, { numeric: 'auto' })
  if (minutos >= 0) return formato.format(0, 'second')
  if (minutos > -60) return formato.format(minutos, 'minute')
  if (minutos > -60 * 24) return formato.format(Math.round(minutos / 60), 'hour')
  return formato.format(Math.round(minutos / 60 / 24), 'day')
}

const IMPORTANTES: Aviso['tipo'][] = ['CONVITE', 'CANDIDATURA_APROVADA', 'EVENTO_CANCELADO', 'EVENTO_MUDOU', 'EVENTO_LEMBRETE', 'EVENTO_COBRADO', 'BANDA_PASSADA', 'NEGOCIACAO_PASSO']

function iconeDo(tipo: Aviso['tipo']): LucideIcon {
  if (tipo === 'EVENTO_CANCELADO') return CalendarX2
  if (tipo === 'EVENTO_LEMBRETE' || tipo === 'EVENTO_COBRADO') return BellRing
  if (tipo === 'BANDA_PASSADA') return Crown
  if (tipo.startsWith('NEGOCIACAO')) return Handshake
  if (tipo.startsWith('CONVITE') || tipo === 'INTEGRANTE_SAIU' || tipo === 'SAIU_COM_CACHE') return Users
  return tipo.startsWith('CANDIDATURA') || tipo === 'VAGA' ? Megaphone : CalendarDays
}

const DIA = 24 * 60 * 60_000

type Props = { avisos: Aviso[]; escolheBanda: (id: number) => void; abreConvite: (bandaId: number) => void }

export function Avisos({ avisos, escolheBanda, abreConvite }: Props) {
  const { t } = usePreferencias()
  const vai = useNavigate()
  const topo = useRef<HTMLElement>(null)
  const [limpando, setLimpando] = useState(false)
  const [lendo, setLendo] = useState<Aviso>()
  const { usuario } = useSessao()
  // Até a pessoa responder, uma linha oferece avisar também com o app fechado
  const [oferece, setOferece] = useState(() => suporta() && Notification.permission === 'default' && !localStorage.getItem('ofereceu') && !usuario?.demonstracao)
  const ultimo = avisos[0]?.id
  useEffect(() => {
    if (ultimo) api('PUT', `/avisos/lidos?ate=${ultimo}`).catch(() => {})
  }, [ultimo])

  const [hoje] = useState(() => new Date().setHours(0, 0, 0, 0))
  const grupos: [string, Aviso[]][] = [[t.agenda.hoje, []], [t.avisos.ontem, []], [t.avisos.semana, []], [t.avisos.antigos, []]]
  for (const a of avisos) {
    const dia = Date.parse(a.criadoEm)
    grupos[dia >= hoje ? 0 : dia >= hoje - DIA ? 1 : dia >= hoje - 6 * DIA ? 2 : 3][1].push(a)
  }

  const apaga = (a: Aviso) => {
    tiraAvisos(a.id)
    void tenta(api('DELETE', `/avisos/${a.id}`))
  }
  const abre = (a: Aviso) => {
    // Recado do app não leva a lugar nenhum: abre inteiro
    if (!a.bandaId) return setLendo(a)
    apaga(a)
    topo.current!.closest('dialog')!.close()
    if (a.tipo === 'CONVITE' || a.tipo === 'CANDIDATURA_APROVADA') return abreConvite(a.bandaId)
    escolheBanda(a.bandaId)
    void vai(destino(a))
  }

  return (
    <div className="md:w-[26rem] md:p-2">
      <header ref={topo} className="mb-2 flex min-h-11 items-center justify-between gap-3 pl-2">
        <h2 className="text-2xl">{t.avisos.titulo}</h2>
        <span className="flex items-center">
          {avisos.length > 0 && <button className="min-h-11 rounded-lg px-3 text-[15px] font-semibold text-suave hover:underline" onClick={() => setLimpando(true)}>{t.avisos.limpar}</button>}
          <button className="grid size-12 place-items-center rounded-full md:hidden" title={t.agenda.fechar} aria-label={t.agenda.fechar} onClick={() => topo.current!.closest('dialog')!.close()}><X size={28} /></button>
        </span>
      </header>
      {oferece && (
        <OferecaNotificacoes
          aoFechar={() => {
            localStorage.setItem('ofereceu', '1')
            setOferece(false)
          }}
        />
      )}
      {avisos.length === 0 && <p className="px-2 pt-2 pb-4 text-wrap text-suave">{t.avisos.vazio}</p>}
      {grupos.map(([nome, lista]) => lista.length > 0 && (
        <section key={nome} className="mb-3">
          <h3 className="mb-1.5 pl-2 text-[15px] font-semibold text-suave">{nome}</h3>
          <ul className="grid grid-cols-1 gap-1">
            {lista.map((a) => <Item key={a.id} aviso={a} aoAbrir={() => abre(a)} aoApagar={() => apaga(a)} escolheBanda={escolheBanda} />)}
          </ul>
        </section>
      ))}
      {limpando && (
        <Confirma
          perigo
          titulo={t.avisos.limparTitulo}
          texto={t.avisos.limparTexto}
          botao={t.avisos.limpar}
          enviar={async () => {
            await api('DELETE', '/avisos')
            tiraAvisos()
          }}
          aoFechar={() => setLimpando(false)}
        />
      )}
      {lendo && (
        <Janela
          titulo="Music Makers"
          aoFechar={() => {
            setLendo(undefined)
            apaga(lendo)
          }}
        >
          <p className="text-wrap break-words">{texto(lendo, t)}</p>
        </Janela>
      )}
    </div>
  )
}

type ItemProps = { aviso: Aviso; aoAbrir: () => void; aoApagar: () => void; escolheBanda: (id: number) => void }

function Item({ aviso: a, aoAbrir, aoApagar, escolheBanda }: ItemProps) {
  const { t, idioma } = usePreferencias()
  const icone = (size: number) => createElement(iconeDo(a.tipo), { size })
  const importante = IMPORTANTES.includes(a.tipo)
  const dia = data(a, t, idioma)
  return (
    <li className={`relative rounded-xl transition-colors ${importante ? 'bg-(--t-selo) text-(--t-selo-tinta)' : 'hover:bg-aba'}`}>
      <button className="flex min-h-14 w-full items-start gap-3 rounded-xl p-3 pr-12 text-left" onClick={aoAbrir}>
        {!a.bandaId ? <Simbolo className="size-11" /> : a.pessoaId ? (
          <span className="relative shrink-0">
            <Foto foto={a.foto} className="size-11" />
            <span className="absolute -right-1.5 -bottom-1 grid size-6 place-items-center rounded-full bg-destaque text-destaque-tinta">{icone(13)}</span>
          </span>
        ) : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-destaque text-destaque-tinta">{icone(20)}</span>}
        <span className="min-w-0">
          <span className={`block break-words ${a.bandaId ? '' : 'line-clamp-3'} ${a.lido ? '' : 'font-bold'}`}>{texto(a, t)}</span>
          {dia && <span className="mt-0.5 block text-[15px]">{dia}</span>}
          <span className={`block text-[15px] ${importante ? 'opacity-85' : 'text-suave'}`}>{haQuanto(a.criadoEm, idioma)}</span>
        </span>
        {!a.lido && <span className="sr-only">{t.avisos.novo}</span>}
      </button>
      <button className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-lg opacity-75 hover:opacity-100" title={t.avisos.apagar} aria-label={`${t.avisos.apagar}: ${texto(a, t)}`} onClick={aoApagar}><X size={20} /></button>
      <Responde aviso={a} depois={aoApagar} escolheBanda={escolheBanda} />
    </li>
  )
}
