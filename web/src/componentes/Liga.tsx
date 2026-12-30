import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

type Props = { rotulo: string; texto?: string; Icone?: LucideIcon; name?: string; ligado: boolean; aoMudar: (ligado: boolean) => void }

// Botão de liga e desliga
export function Liga({ rotulo, texto, Icone, name, ligado, aoMudar }: Props) {
  const id = useId()
  return (
    <>
      {name && ligado && <input type="hidden" name={name} value="sim" />}
      <button type="button" role="switch" aria-checked={ligado} aria-labelledby={id} aria-describedby={texto && `${id}-texto`} className="group flex min-h-13 w-full items-center justify-between gap-4 text-left font-semibold" onClick={() => aoMudar(!ligado)}>
        <span className="flex min-w-0 items-center gap-4">{Icone && <Icone size={20} className="shrink-0" />} <span className="min-w-0"><span id={id}>{rotulo}</span>{texto && <span id={`${id}-texto`} className="mt-0.5 block text-[15px] font-normal text-wrap break-words text-suave">{texto}</span>}</span></span>
        <span className="h-8 w-14 shrink-0 rounded-full bg-suave/40 p-1 transition-colors group-aria-checked:bg-botao"><i className="block size-6 rounded-full bg-white shadow transition-[translate] group-aria-checked:translate-x-6 group-aria-checked:bg-botao-tinta" /></span>
      </button>
    </>
  )
}
