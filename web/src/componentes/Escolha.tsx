import type { ComponentType } from 'react'

type Props<T extends string> = { rotulo: string; atual: T; opcoes: [valor: T, nome: string, Icone?: ComponentType<{ size?: number }>, curto?: string][]; aoEscolher: (valor: T) => void; className?: string }

export function Escolha<T extends string>({ rotulo, atual, opcoes, aoEscolher, className = 'bg-aba' }: Props<T>) {
  return (
    <div role="group" aria-label={rotulo} className={`flex rounded-full p-1.5 ${className}`}>
      {opcoes.map(([valor, nome, Icone, curto]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={atual === valor}
          aria-label={curto && `${curto}, ${nome}`}
          className="flex min-h-12 flex-auto items-center justify-center gap-2 rounded-full px-2 font-bold whitespace-nowrap transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta max-[359px]:px-1 max-[359px]:text-sm sm:px-4"
          onClick={() => aoEscolher(valor)}
        >
          {Icone && <Icone size={17} />}
          {curto ?? nome}
        </button>
      ))}
    </div>
  )
}
