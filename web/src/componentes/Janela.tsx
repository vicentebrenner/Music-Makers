import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'

// No celular sobe de baixo; no computador fica no meio
export function Janela({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const { t } = usePreferencias()
  const ref = useRef<HTMLDialogElement>(null)
  // Selecionar um texto e soltar o mouse fora não pode fechar
  const tocouFora = useRef(false)
  useEffect(() => {
    const janela = ref.current!
    if (!janela.open) janela.showModal()
  }, [])

  return (
    <dialog
      // No React o "close" sobe: fechar a de dentro fecharia também a de fora
      ref={ref}
      aria-label={titulo}
      onClose={(e) => e.target === e.currentTarget && aoFechar()}
      onPointerDown={(e) => { tocouFora.current = e.target === e.currentTarget }}
      onClick={(e) => tocouFora.current && e.target === e.currentTarget && ref.current?.close()}
      className="janela m-auto max-h-[92svh] w-full max-w-lg overscroll-contain rounded-[32px] bg-fundo text-tinta backdrop:bg-black/40 backdrop:backdrop-blur-md max-md:mb-0 max-md:max-w-full max-md:rounded-b-none"
    >
      <div className="p-6 max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="min-w-0 text-3xl break-words">{titulo}</h2>
          <button type="button" className="-mr-2 grid size-12 shrink-0 place-items-center rounded-full transition-colors hover:bg-aba" title={t.agenda.fechar} aria-label={t.agenda.fechar} onClick={() => ref.current?.close()}><X size={28} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
