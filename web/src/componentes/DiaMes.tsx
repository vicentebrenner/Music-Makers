import { usePreferencias } from '../preferencias/contexto'

// Quadradinho com dia e mês, como em uma folhinha
export function DiaMes({ data, className = 'bg-destaque text-destaque-tinta' }: { data: string; className?: string }) {
  const { idioma } = usePreferencias()
  const dia = new Date(data)
  const mes = new Intl.DateTimeFormat(idioma, { month: 'short' }).format(dia).replace('.', '')
  return (
    <span className={`grid size-14 shrink-0 place-content-center rounded-2xl text-center ${className}`} aria-hidden="true">
      <b className="text-2xl leading-none font-[850] tracking-tight">{dia.getDate()}</b>
      <span className="text-[13px] leading-tight font-bold uppercase">{mes}</span>
    </span>
  )
}
