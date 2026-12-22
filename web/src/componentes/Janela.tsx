import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoIcone } from './BotaoIcone'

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
      ref={ref}
      aria-label={titulo}
      onClose={aoFechar}
      onPointerDown={(e) => { tocouFora.current = e.target === e.currentTarget }}
      onClick={(e) => tocouFora.current && e.target === e.currentTarget && ref.current?.close()}
      className="janela m-auto max-h-[92svh] w-full max-w-lg overscroll-contain rounded-[32px] bg-fundo text-tinta backdrop:bg-black/40 backdrop:backdrop-blur-md max-md:mb-0 max-md:max-w-full max-md:rounded-b-none"
    >
      <div className="p-6 max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="min-w-0 text-3xl break-words">{titulo}</h2>
          <BotaoIcone nome={t.agenda.fechar} Icone={X} className="bg-aba" aoClicar={() => ref.current?.close()} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
