import { usePreferencias } from '../preferencias/contexto'

// O dia e o mês em um pedaço de ingresso
export function DiaMes({ data }: { data: string }) {
  const { idioma } = usePreferencias()
  const dia = new Date(data)
  const mes = new Intl.DateTimeFormat(idioma, { month: 'short' }).format(dia).replace('.', '')
  return (
    <span className="grid size-14 shrink-0 place-content-center rounded-lg border-l-3 border-dashed border-(--cor) bg-ingresso text-center text-ingresso-tinta ring-1 ring-black/10" aria-hidden="true">
      <b className="text-2xl leading-none font-extrabold tracking-tight">{dia.getDate()}</b>
      <span className="text-[13px] leading-tight font-semibold">{mes}</span>
    </span>
  )
}
