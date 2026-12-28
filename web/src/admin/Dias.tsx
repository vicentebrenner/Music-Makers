import { useState } from 'react'
import { numero } from './numero'

type Props = { titulo: string; explica: string; dias: { dia: string; valor: number }[] }

const curto = (dia: string) => dia.slice(5).split('-').reverse().join('/')

// Passar o mouse ou tocar em um dia mostra o número dele no alto
export function Dias({ titulo, explica, dias }: Props) {
  const [escolhido, setEscolhido] = useState<number>()
  const { dia, valor } = dias[escolhido ?? dias.length - 1]
  const maior = Math.max(...dias.map((d) => d.valor))
  return (
    <section className="min-w-0 rounded-[28px] bg-aba p-5">
      <h2 className="text-2xl">{titulo}</h2>
      <p className="mt-1 text-suave"><b className="text-tinta">{numero(valor)}</b> {escolhido === undefined ? 'hoje' : `em ${curto(dia)}`}</p>
      <p className="mt-1 text-[15px] text-wrap text-suave">{explica}</p>
      <div className="mt-4 flex h-32 border-b-2 border-suave/40" aria-hidden="true" onPointerLeave={(e) => e.pointerType === 'mouse' && setEscolhido(undefined)}>
        {dias.map((d, i) => (
          <i key={d.dia} className="flex flex-1 items-end px-px hover:bg-fundo" onPointerEnter={() => setEscolhido(i)}>
            <b className="block w-full rounded-t bg-show" style={{ height: maior ? `${(d.valor / maior) * 100}%` : 0 }} />
          </i>
        ))}
      </div>
      <p className="mt-2 flex justify-between text-[13px] text-suave" aria-hidden="true"><span>{curto(dias[0].dia)}</span><span>{curto(dias.at(-1)!.dia)}</span></p>
      <div className="sr-only">
        <table>
          <caption>{titulo} por dia</caption>
          <tbody>{dias.map((d) => <tr key={d.dia}><th scope="row">{curto(d.dia)}</th><td>{d.valor}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  )
}
