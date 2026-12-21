import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'

// No celular sobe de baixo; no computador fica no meio
export function Janela({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const { t } = usePreferencias()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const janela = ref.current!
    if (!janela.open) janela.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onClose={aoFechar}
      className="janela m-auto max-h-[92svh] w-full max-w-lg overscroll-contain rounded-[32px] bg-fundo p-6 text-tinta backdrop:bg-black/50 max-md:mb-0 max-md:max-w-full max-md:rounded-b-none max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-3xl">{titulo}</h2>
        <button className="grid size-11 shrink-0 place-items-center rounded-full bg-aba" aria-label={t.agenda.fechar} onClick={() => ref.current?.close()}>
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  )
}
