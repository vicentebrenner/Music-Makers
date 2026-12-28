import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

// Cada dado com ícone e nome. O que vier vazio não aparece
export function Informacoes({ itens, className = 'sm:grid-cols-2 lg:grid-cols-4' }: { itens: [Icone: LucideIcon, nome: string, valor: ReactNode][]; className?: string }) {
  return (
    <dl className={`grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.75rem),1fr))] gap-x-5 gap-y-5 ${className}`}>
      {itens.filter(([, , valor]) => valor).map(([Icone, nome, valor]) => (
        <div key={nome} className="relative min-w-0 pl-9">
          <dt className="text-[15px] opacity-75"><Icone size={22} className="absolute top-0.5 left-0" aria-hidden="true" /> {nome}</dt>
          <dd className="font-bold break-words">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}
