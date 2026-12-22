type Props<T extends string> = { rotulo: string; atual: T; opcoes: [T, string][]; aoEscolher: (valor: T) => void; className?: string }

export function Escolha<T extends string>({ rotulo, atual, opcoes, aoEscolher, className = 'bg-aba' }: Props<T>) {
  return (
    <div role="group" aria-label={rotulo} className={`flex rounded-full p-1.5 ${className}`}>
      {opcoes.map(([valor, nome]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={atual === valor}
          className="min-h-12 flex-auto rounded-full px-2 font-bold whitespace-nowrap transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta max-[359px]:px-1 max-[359px]:text-sm sm:px-4"
          onClick={() => aoEscolher(valor)}
        >
          {nome}
        </button>
      ))}
    </div>
  )
}
