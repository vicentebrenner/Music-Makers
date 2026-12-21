import { Bell } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { diaPorExtenso, hora } from '../agenda/datas'
import { api, type Aviso } from '../api/cliente'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import type { Idioma } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'
import { recarregaAvisos } from './useAvisos'

export function Sino({ naoLidos, aoAbrir }: { naoLidos: number; aoAbrir: () => void }) {
  const { t } = usePreferencias()
  return (
    <button
      className="relative grid size-12 shrink-0 place-items-center rounded-full bg-aba"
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

const destino = ({ tipo, alvoId }: Aviso) => {
  switch (tipo) {
    case 'CONVITE':
    case 'CANDIDATURA_APROVADA':
      return '/painel'
    case 'CONVITE_ACEITO':
    case 'CONVITE_RECUSADO':
      return '/membros'
    case 'CANDIDATURA':
      return `/vagas/${alvoId}`
    case 'CANDIDATURA_RECUSADA':
      return '/vagas?aba=minhas'
    case 'EVENTO_CANCELADO':
      return '/agenda'
    default:
      return `/agenda/${alvoId}`
  }
}

function texto({ tipo, resposta, banda, pessoa, assunto, quando }: Aviso, t: Textos, idioma: Idioma) {
  const dia = quando && diaPorExtenso(quando, idioma)
  const partes: Record<string, string | null> = {
    banda,
    pessoa,
    // Evento sem nome chega com o tipo no lugar
    assunto: t.agenda.tipos[assunto as keyof Textos['agenda']['tipos']] ?? assunto,
    quando: dia && `${idioma === 'en' ? dia : dia[0].toLowerCase() + dia.slice(1)}, ${hora(quando, idioma)}`,
  }
  return (tipo === 'PRESENCA' ? t.avisos.respostas[resposta!] : t.avisos.tipos[tipo]).replace(/\{(\w+)\}/g, (_, nome) => partes[nome] ?? '')
}

function haQuanto(criadoEm: string, idioma: Idioma) {
  const minutos = Math.round((Date.parse(criadoEm) - Date.now()) / 60_000)
  const formato = new Intl.RelativeTimeFormat(idioma, { numeric: 'auto' })
  if (minutos >= 0) return formato.format(0, 'second')
  if (minutos > -60) return formato.format(minutos, 'minute')
  if (minutos > -60 * 24) return formato.format(Math.round(minutos / 60), 'hour')
  return formato.format(Math.round(minutos / 60 / 24), 'day')
}

type Props = { avisos: Aviso[]; escolheBanda: (id: number) => void; aoFechar: () => void }

export function Avisos({ avisos, escolheBanda, aoFechar }: Props) {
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

  return (
    <Janela titulo={t.avisos.titulo} aoFechar={fecha}>
      {avisos.length === 0 && <p className="text-suave">{t.avisos.vazio}</p>}
      <ul className="-mx-3 grid gap-1">
        {avisos.map((a) => (
          <li key={a.id}>
            <button
              className="flex min-h-14 w-full items-start gap-3 rounded-3xl p-3 text-left transition-colors hover:bg-aba"
              onClick={() => {
                fecha()
                escolheBanda(a.bandaId)
                void vai(destino(a))
              }}
            >
              <i className={`mt-2 size-2.5 shrink-0 rounded-full ${a.lido ? '' : 'bg-destaque'}`} />
              <span className="min-w-0">
                <span className={`block break-words ${a.lido ? '' : 'font-bold'}`}>{texto(a, t, idioma)}</span>
                <span className="text-[15px] text-suave">{haQuanto(a.criadoEm, idioma)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Janela>
  )
}
