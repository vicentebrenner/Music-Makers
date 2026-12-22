import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function Vazio({ Icone, texto, children }: { Icone: LucideIcon; texto: string; children?: ReactNode }) {
  return (
    <div className="surge grid justify-items-center gap-5 rounded-[32px] bg-aba px-6 py-12 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-destaque text-destaque-tinta"><Icone size={28} /></span>
      <p className="max-w-sm text-lg font-semibold">{texto}</p>
      {children}
    </div>
  )
}
