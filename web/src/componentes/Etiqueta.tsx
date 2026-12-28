import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

// Dado curto com o nome ao lado: Tom Am, Batida 120
export function Etiqueta({ nome, Icone, className = 'bg-fundo', children }: { nome?: string; Icone?: LucideIcon; className?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[15px] font-bold whitespace-nowrap ${className}`}>
      {Icone && <Icone size={16} aria-hidden="true" />}
      {nome && <span className="font-medium text-suave">{nome}</span>}
      {children}
    </span>
  )
}
