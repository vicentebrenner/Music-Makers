import { ChevronDown } from 'lucide-react'

// O que acontece ao tocar em cada botão da tela
export function OQueFaz({ itens }: { itens: [botao: string, explica: string][] }) {
  return (
    <details className="group mb-4 rounded-[28px] bg-aba px-5">
      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">O que cada botão faz <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
      <dl className="grid gap-3 pb-5 text-[15px]">
        {itens.map(([botao, explica]) => <div key={botao}><dt className="font-bold">{botao}</dt><dd className="text-wrap text-suave first-letter:uppercase">{explica}</dd></div>)}
      </dl>
    </details>
  )
}
