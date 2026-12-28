import { Check, Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const GASTOS = { som: 480, transporte: 150, divulgacao: 120 }
type Gasto = keyof typeof GASTOS
// Os cinco meses de antes, em reais por pessoa; o último é o que a pessoa monta
const ANTES = [310, 180, 420, 260, 390]

export function Cache() {
  const { t, idioma } = usePreferencias()
  const [cache, setCache] = useState(3200)
  const [pessoas, setPessoas] = useState(5)
  const [gastos, setGastos] = useState<Gasto[]>(['som', 'transporte'])
  const reais = new Intl.NumberFormat(idioma, { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
  const sobra = cache - gastos.reduce((soma, g) => soma + GASTOS[g], 0)
  const parte = Math.floor(sobra / pessoas)
  const maior = Math.max(...ANTES, parte)
  const estiloPasso = 'grid size-11 place-items-center rounded-full bg-white/12 transition-colors hover:bg-white/20 disabled:opacity-40'

  return (
    <div className="grid gap-5 rounded-[32px] bg-white/8 p-5 text-left text-white sm:p-7">
      <div className="flex items-end justify-between gap-4">
        <p aria-live="polite">
          <span className="block text-white/75">{t.inicio.cache.cada}</span>
          <b className="block text-[clamp(3rem,6vw,4.5rem)] leading-none font-[850] tracking-tighter tabular-nums">{reais.format(parte)}</b>
        </p>
        <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
          {[...ANTES, parte].map((valor, i) => (
            <i key={i} className={`w-3.5 rounded-t-md transition-[height] duration-500 max-[359px]:w-2 sm:w-5 ${i === ANTES.length ? 'bg-(--f2)' : 'bg-white/25'}`} style={{ height: `${(valor / maior) * 100}%` }} />
          ))}
        </div>
      </div>

      <div className="flex h-9 gap-1 overflow-hidden rounded-xl" aria-hidden="true">
        {gastos.map((g) => <i key={g} className="bg-white/30 transition-[flex-grow] duration-500" style={{ flex: `${GASTOS[g]} 0 0` }} />)}
        {Array.from({ length: pessoas }, (_, i) => <i key={i} className="bg-(--f2) transition-[flex-grow] duration-500" style={{ flex: `${parte} 0 0` }} />)}
      </div>

      <label className="block">
        <span className="flex justify-between font-bold"><span>{t.inicio.cache.cache}</span> <span className="tabular-nums">{reais.format(cache)}</span></span>
        <input className="mt-2 h-11 w-full cursor-pointer accent-(--f2)" type="range" min={1000} max={8000} step={100} value={cache} aria-valuetext={reais.format(cache)} onChange={(e) => setCache(Number(e.target.value))} />
      </label>

      <div className="flex flex-wrap gap-2" role="group" aria-label={t.inicio.cache.gastos}>
        {(Object.keys(GASTOS) as Gasto[]).map((g) => {
          const dentro = gastos.includes(g)
          return (
            <button
              key={g}
              aria-pressed={dentro}
              className="flex min-h-11 items-center gap-2 rounded-full bg-white/12 px-4 font-bold transition-colors hover:bg-white/20 aria-pressed:bg-white aria-pressed:text-[#17181c]"
              onClick={() => setGastos(dentro ? gastos.filter((outro) => outro !== g) : [...gastos, g])}
            >
              {dentro ? <Check size={17} /> : <Plus size={17} />} {t.inicio.cache[g]} {reais.format(GASTOS[g])}
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-bold">{t.inicio.cache.pessoas}</span>
        <span className="flex items-center gap-3">
          <button className={estiloPasso} aria-label={t.inicio.cache.menos} disabled={pessoas === 1} onClick={() => setPessoas(pessoas - 1)}><Minus size={18} /></button>
          <b className="w-6 text-center text-xl tabular-nums" aria-live="polite">{pessoas}</b>
          <button className={estiloPasso} aria-label={t.inicio.cache.mais} disabled={pessoas === 10} onClick={() => setPessoas(pessoas + 1)}><Plus size={18} /></button>
        </span>
      </div>
    </div>
  )
}
