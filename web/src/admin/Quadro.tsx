import { numero } from './numero'

// mudou: a diferença para antes, com o sinal
type Props = { nome: string; valor: string; explica: string; mudou?: number; desde?: string }

export function Quadro({ nome, valor, explica, mudou, desde }: Props) {
  return (
    <section className="min-w-0 rounded-xl bg-aba p-5 max-sm:px-4">
      <h3 className="text-base !leading-snug !font-semibold !tracking-normal">{nome}</h3>
      <strong className="mt-2 block text-[clamp(1.75rem,4vw,2.5rem)] leading-none font-extrabold tracking-tight">{valor}</strong>
      {mudou !== undefined && <p className={`mt-2 text-[15px] font-semibold text-wrap ${mudou > 0 ? 'text-entrada' : mudou < 0 ? 'text-erro-tinta' : 'text-suave'}`}>{mudou > 0 ? '+' : mudou < 0 ? '−' : ''}{numero(Math.abs(mudou))} {desde}</p>}
      <p className="mt-2 text-[15px] text-wrap text-suave">{explica}</p>
    </section>
  )
}
