import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { reais } from './dinheiro'
import type { Mes } from './meses'

type Props = { meses: Mes[]; escolhido?: string; escondido: boolean; aoEscolher: (mes: string) => void }

// Degrau redondo da escala: 1, 2 ou 5 seguido de zeros
function degrau(tamanho: number) {
  const base = 10 ** Math.floor(Math.log10(tamanho / 4 || 1))
  return base * ([1, 2, 5].find((n) => tamanho / (n * base) <= 5) ?? 10)
}

// Entradas e saídas lado a lado, com a linha do saldo por cima, tudo na mesma escala
export function Grafico({ meses, escolhido, escondido, aoEscolher }: Props) {
  const { t, idioma } = usePreferencias()
  const [apontado, setApontado] = useState<string>()
  const saldos = meses.map((m) => m.entrou - m.saiu)
  const maior = Math.max(...meses.flatMap((m) => [m.entrou, m.saiu]), 1)
  const menor = Math.min(0, ...saldos)
  const passo = degrau(maior - menor)
  const [teto, piso] = [Math.ceil(maior / passo) * passo, Math.floor(menor / passo) * passo]
  const altura = (valor: number) => ((valor - piso) / (teto - piso)) * 100
  const riscos = Array.from({ length: Math.round((teto - piso) / passo) + 1 }, (_, i) => piso + i * passo)
  const curto = new Intl.NumberFormat(idioma, { notation: 'compact', maximumFractionDigits: 1 })
  const nomeCurto = new Intl.DateTimeFormat(idioma, { month: 'short' })
  const nomeLongo = new Intl.DateTimeFormat(idioma, { month: 'long', year: 'numeric' })
  const mostrado = meses.find((m) => m.chave === (apontado ?? escolhido)) ?? meses.at(-1)!
  const valores = ({ entrou, saiu }: Mes) => [[t.painel.entrou, entrou, 'bg-(--g-entrou)'], [t.caixa.saiu, saiu, 'bg-(--g-saiu)'], [t.caixa.saldo, entrou - saiu, 'bg-tinta']] as const

  return (
    <section className="flex min-w-0 flex-col rounded-xl bg-aba p-5 sm:p-6">
      <h2 className="text-2xl">{t.caixa.porMes}</h2>
      {/* Legenda e valores do mês apontado. O leitor de tela lê os mesmos números em cada mês */}
      <div aria-hidden="true" className="mt-2 mb-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px]">
        <span className="w-full font-semibold text-suave first-letter:uppercase">{nomeLongo.format(mostrado.inicio)}</span>
        {valores(mostrado).map(([nome, valor, cor], i) => (
          <span key={nome} className="flex items-center gap-2 whitespace-nowrap">
            <i className={`w-3 ${i === 2 ? 'h-0.5' : 'h-3 rounded-sm'} ${cor}`} />
            <span className="text-suave">{nome}</span> {!escondido && <b className="tabular-nums">{reais(valor, idioma)}</b>}
          </span>
        ))}
      </div>
      <div className={`relative min-h-52 flex-1 ${escondido ? '' : 'pl-11'}`}>
        <div className="relative h-full min-h-52 pb-8">
          <div className="relative h-full min-h-44">
            {riscos.map((valor) => (
              <div key={valor} aria-hidden="true" className={`absolute inset-x-0 border-t ${valor === 0 ? 'border-suave' : 'border-linha'}`} style={{ bottom: `${altura(valor)}%` }}>
                {!escondido && <span className="absolute right-full mr-2 -translate-y-1/2 text-[13px] text-suave tabular-nums">{curto.format(valor)}</span>}
              </div>
            ))}
            <ul className="absolute inset-0 flex" onPointerLeave={() => setApontado(undefined)}>
              {meses.map((m, i) => (
                <li key={m.chave} className="relative flex-1">
                  <button
                    className="absolute inset-x-0 top-0 -bottom-8 rounded-lg transition-colors hover:bg-tinta/6 aria-pressed:bg-tinta/8"
                    aria-pressed={m.chave === escolhido}
                    aria-label={`${nomeCurto.format(m.inicio).replace('.', '')}, ${nomeLongo.format(m.inicio)}${escondido ? '' : `: ${valores(m).map(([nome, valor]) => `${nome} ${reais(valor, idioma)}`).join(', ')}`}`}
                    onPointerEnter={() => setApontado(m.chave)}
                    onFocus={() => setApontado(m.chave)}
                    onBlur={() => setApontado(undefined)}
                    onClick={() => aoEscolher(m.chave)}
                  >
                    <span className={`absolute inset-x-0 bottom-1.5 text-center text-[13px] ${m === mostrado ? 'font-bold' : 'text-suave'}`}>{nomeCurto.format(m.inicio).replace('.', '')}</span>
                  </button>
                  <div className="pointer-events-none absolute inset-x-0 flex items-end justify-center gap-0.5" style={{ bottom: `${altura(0)}%`, height: `${100 - altura(0)}%` }}>
                    {[m.entrou, m.saiu].map((valor, tipo) => (
                      <i key={tipo} className={`w-[26%] max-w-6 rounded-t ${tipo ? 'bg-(--g-saiu)' : 'bg-(--g-entrou)'}`} style={{ height: `${(valor / teto) * 100}%` }} />
                    ))}
                  </div>
                  <i className="pointer-events-none absolute left-1/2 z-1 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-tinta ring-2 ring-aba" style={{ bottom: `${altura(saldos[i])}%` }} />
                </li>
              ))}
            </ul>
            <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
              {[['var(--aba)', 5], ['var(--tinta)', 2]].map(([cor, grossura]) => (
                <polyline
                  key={cor}
                  points={saldos.map((saldo, i) => `${((i + 0.5) / meses.length) * 100},${100 - altura(saldo)}`).join(' ')}
                  fill="none"
                  stroke={String(cor)}
                  strokeWidth={grossura}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </section>
  )
}
