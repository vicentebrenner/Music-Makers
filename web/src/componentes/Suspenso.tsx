import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react'

const MARGEM = 12
const ALTURA = 380

type Props = { ancora: RefObject<HTMLElement | null>; rotulo: string; aoFechar: () => void; altura?: number; semTitulo?: boolean; children: ReactNode }

// Abre colado ao botão que o chamou. No celular sobe de baixo
export function Suspenso({ ancora, rotulo, aoFechar, altura = ALTURA, semTitulo, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useLayoutEffect(() => {
    const painel = ref.current!
    if (!painel.open) painel.showModal()
    const posiciona = () => {
      if (!matchMedia('(min-width: 48rem)').matches) return painel.removeAttribute('style')
      const alvo = ancora.current!.getBoundingClientRect()
      painel.style.minWidth = `${alvo.width}px`
      const [embaixo, emCima] = [innerHeight - alvo.bottom - MARGEM * 2, alvo.top - MARGEM * 2]
      const desce = embaixo >= Math.min(painel.scrollHeight, altura) || embaixo >= emCima
      painel.style.maxHeight = `${Math.max(120, Math.min(altura, desce ? embaixo : emCima))}px`
      painel.style.left = `${Math.max(MARGEM, Math.min(alvo.left, document.documentElement.clientWidth - painel.offsetWidth - MARGEM))}px`
      painel.style.top = desce ? `${alvo.bottom + 6}px` : `${alvo.top - painel.offsetHeight - 6}px`
    }
    const rolou = (e: Event) => e.target !== painel && posiciona()
    posiciona()
    addEventListener('scroll', rolou, true)
    addEventListener('resize', posiciona)
    return () => {
      removeEventListener('scroll', rolou, true)
      removeEventListener('resize', posiciona)
    }
  }, [ancora, altura])

  return (
    <dialog
      ref={ref}
      aria-label={rotulo}
      onClose={(e) => e.target === e.currentTarget && aoFechar()}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="suspenso m-0 max-w-[calc(100vw-1.5rem)] overflow-y-auto overscroll-contain rounded-3xl bg-fundo text-base font-medium text-tinta shadow-2xl ring-2 ring-aba backdrop:bg-transparent max-md:mt-auto max-md:max-h-[80svh] max-md:w-full max-md:max-w-full max-md:rounded-b-none max-md:backdrop:bg-black/40"
    >
      <div className="p-2 max-md:p-4 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]">
        {!semTitulo && <p className="px-3 pt-1 pb-3 text-lg font-bold md:hidden" aria-hidden="true">{rotulo}</p>}
        {children}
      </div>
    </dialog>
  )
}
