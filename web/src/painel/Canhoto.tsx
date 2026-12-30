import { Clock, DoorOpen, MapPin, Users } from 'lucide-react'
import { hora, horario } from '../agenda/datas'
import type { Evento } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'

// O pedaço do ingresso que se destaca: dia, hora e lugar do próximo compromisso
export function Canhoto({ evento }: { evento: Evento }) {
  const { t, idioma } = usePreferencias()
  const dia = new Date(evento.inicio)
  const nome = (parte: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(idioma, parte).format(dia)
  const vao = `${evento.confirmados}${evento.pessoas ? ` ${t.agenda.de} ${evento.pessoas.length}` : ''} ${t.agenda.confirmados}`
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-4 border-dashed border-[#08090b] bg-ingresso rounded-b-xl p-5 text-ingresso-tinta max-md:border-t-3 md:flex-col md:rounded-l-none md:rounded-r-xl md:border-l-3 md:p-6">
      <p className="font-semibold">
        <span className="block first-letter:uppercase">{nome({ weekday: 'long' })}</span>
        <b className="my-1 block text-7xl leading-[0.85] font-extrabold tracking-tighter md:text-8xl">{dia.getDate()}</b>
        <span className="block text-xl font-bold">{nome({ month: 'long' })}</span>
      </p>
      <ul className="grid min-w-0 content-end gap-1.5 font-bold">
        {([[Clock, hora(evento.inicio, idioma)], [DoorOpen, evento.chegada && `${t.agenda.chegada} ${horario(evento.chegada, idioma)}`], [MapPin, evento.local], [Users, vao]] as const).map(([Icone, texto], i) => texto && (
          <li key={i} className="flex items-start gap-2"><Icone size={17} className="mt-1 shrink-0" aria-hidden="true" /><span className="min-w-0 break-words">{texto}</span></li>
        ))}
      </ul>
      <i className="codigo-de-barras h-9 w-full max-md:hidden" aria-hidden="true" />
    </div>
  )
}
