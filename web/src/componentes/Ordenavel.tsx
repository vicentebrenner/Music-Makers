import { GripVertical } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'

const ALTURA = 72
const BORDA = 100

type Props<T> = {
  itens: T[]
  // Sem função, a ordem é só leitura
  aoOrdenar?: (itens: T[]) => void
  rotulo: (item: T) => string
  children: (item: T, posicao: number) => ReactNode
}

function muda<T>(itens: T[], de: number, para: number) {
  const nova = [...itens]
  nova.splice(para, 0, ...nova.splice(de, 1))
  return nova
}

// Arrasta com dedo ou mouse. Todas as linhas têm a mesma altura, então só a posição é calculada
export function Ordenavel<T extends { id: number }>({ itens, aoOrdenar, rotulo, children }: Props<T>) {
  const [de, setDe] = useState(-1)
  const [y, setY] = useState(0)
  const dedo = useRef(0)
  const comeco = useRef(0)
  const arrastando = de >= 0
  const para = arrastando ? Math.max(0, Math.min(itens.length - 1, Math.round(de + y / ALTURA))) : -1

  useEffect(() => {
    if (!arrastando) return
    let quadro = requestAnimationFrame(function segue() {
      const passo = dedo.current < BORDA ? -10 : dedo.current > innerHeight - BORDA ? 10 : 0
      if (passo) scrollBy({ top: passo, behavior: 'instant' })
      setY(dedo.current + scrollY - comeco.current)
      quadro = requestAnimationFrame(segue)
    })
    return () => cancelAnimationFrame(quadro)
  }, [arrastando])

  const pega = (e: PointerEvent, i: number) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dedo.current = e.clientY
    comeco.current = e.clientY + scrollY
    setY(0)
    setDe(i)
  }
  const solta = () => {
    if (arrastando && para !== de) aoOrdenar?.(muda(itens, de, para))
    setDe(-1)
  }
  const tecla = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const destino = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
    if (destino < 0 || destino >= itens.length) return
    e.preventDefault()
    const alca = e.currentTarget
    aoOrdenar?.(muda(itens, i, destino))
    requestAnimationFrame(() => alca.focus())
  }

  return (
    <ol>
      {itens.map((item, i) => {
        const afasta = !arrastando || i === de ? 0 : i > de && i <= para ? -ALTURA : i < de && i >= para ? ALTURA : 0
        return (
          <li
            // O mesmo item pode aparecer de novo: a música do bis
            key={`${item.id}-${itens.slice(0, i).filter((outro) => outro.id === item.id).length}`}
            className={`relative flex items-center gap-1 rounded-xl select-none ${i === de ? 'z-10 bg-fundo shadow-(--sombra)' : arrastando ? 'transition-[translate] duration-200' : ''}`}
            style={{ height: ALTURA, translate: `0 ${i === de ? y : afasta}px` }}
          >
            {aoOrdenar && (
              <button
                aria-label={`${rotulo(item)}, ${i + 1} / ${itens.length}`}
                className="grid h-full w-11 shrink-0 cursor-grab touch-none place-items-center text-suave active:cursor-grabbing"
                onPointerDown={(e) => pega(e, i)}
                onPointerMove={(e) => { dedo.current = e.clientY }}
                onPointerUp={solta}
                onPointerCancel={() => setDe(-1)}
                onKeyDown={(e) => tecla(e, i)}
              >
                <GripVertical size={20} />
              </button>
            )}
            {children(item, i)}
          </li>
        )
      })}
    </ol>
  )
}
