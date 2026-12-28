import { Bell, CalendarDays, Megaphone, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { api, type Aviso } from '../api/cliente'
import { Janela } from '../componentes/Janela'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import type { Idioma } from '../preferencias/contexto'
import { destino, texto } from './texto'
import { recarregaAvisos } from './useAvisos'

export function Sino({ naoLidos, aoAbrir }: { naoLidos: number; aoAbrir: () => void }) {
  const { t } = usePreferencias()
  return (
    <button
      className="relative grid size-12 shrink-0 place-items-center rounded-full bg-aba"
      title={t.avisos.titulo}
      aria-label={naoLidos ? `${t.avisos.titulo}: ${naoLidos} ${t.avisos.novos}` : t.avisos.titulo}
      onClick={aoAbrir}
    >
      <Bell key={naoLidos} size={20} className={naoLidos ? 'toca' : ''} />
      {naoLidos > 0 && (
        <span className="absolute -top-0.5 -right-0.5 grid h-6 min-w-6 place-items-center rounded-full bg-destaque px-1.5 text-[13px] font-[850] text-destaque-tinta">{naoLidos}</span>
      )}
    </button>
  )
}

function haQuanto(criadoEm: string, idioma: Idioma) {
  const minutos = Math.round((Date.parse(criadoEm) - Date.now()) / 60_000)
  const formato = new Intl.RelativeTimeFormat(idioma, { numeric: 'auto' })
  if (minutos >= 0) return formato.format(0, 'second')
  if (minutos > -60) return formato.format(minutos, 'minute')
  if (minutos > -60 * 24) return formato.format(Math.round(minutos / 60), 'hour')
  return formato.format(Math.round(minutos / 60 / 24), 'day')
}

type Props = { avisos: Aviso[]; escolheBanda: (id: number) => void; abreConvite: (bandaId: number) => void; aoFechar: () => void }

export function Avisos({ avisos, escolheBanda, abreConvite, aoFechar }: Props) {
  const { t, idioma } = usePreferencias()
  const vai = useNavigate()
  const ultimo = avisos[0]?.id

  // A lista só recarrega ao fechar: enquanto está aberta, dá para ver o que é novo
  useEffect(() => {
    if (ultimo) api('PUT', `/avisos/lidos?ate=${ultimo}`).catch(() => {})
  }, [ultimo])
  const fecha = () => {
    void recarregaAvisos()
    aoFechar()
  }

  const [hoje] = useState(() => new Date().toDateString())
  const deHoje = avisos.filter((a) => new Date(a.criadoEm).toDateString() === hoje)
  const grupos: [string, Aviso[]][] = [[t.agenda.hoje, deHoje], [t.avisos.antes, avisos.slice(deHoje.length)]]

  return (
    <Janela titulo={t.avisos.titulo} aoFechar={fecha}>
      {avisos.length === 0 && <Vazio Icone={Bell} texto={t.avisos.vazio} />}
      {grupos.map(([nome, lista]) => lista.length > 0 && (
        <section key={nome} className="mb-4">
          <h3 className="mb-1 font-semibold text-suave">{nome}</h3>
          <ul className="-mx-3 grid grid-cols-1 gap-1">
            {lista.map((a) => {
              const Icone = a.tipo.startsWith('CONVITE') ? Users : a.tipo.startsWith('CANDIDATURA') || a.tipo === 'VAGA' ? Megaphone : a.bandaId ? CalendarDays : Bell
              return (
                <li key={a.id}>
                  <button
                    className="flex min-h-14 w-full items-start gap-3 rounded-3xl p-3 text-left transition-colors hover:bg-aba"
                    onClick={() => {
                      fecha()
                      if (a.bandaId && (a.tipo === 'CONVITE' || a.tipo === 'CANDIDATURA_APROVADA')) return abreConvite(a.bandaId)
                      if (a.bandaId) escolheBanda(a.bandaId)
                      void vai(destino(a))
                    }}
                  >
                    <span className={`grid size-11 shrink-0 place-items-center rounded-full ${a.lido ? 'bg-aba' : 'bg-destaque text-destaque-tinta'}`}><Icone size={18} /></span>
                    <span className="min-w-0">
                      <span className={`block break-words ${a.lido ? '' : 'font-bold'}`}>{texto(a, t, idioma)}</span>
                      <span className="text-[15px] text-suave">{haQuanto(a.criadoEm, idioma)}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </Janela>
  )
}
