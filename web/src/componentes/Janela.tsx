import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { estiloBotao, estiloLeve } from './estilos'

// No celular sobe de baixo; no computador fica no meio. Larga: formulário comprido, em duas colunas
export function Janela({ titulo, aoFechar, larga, children }: { titulo: string; aoFechar: () => void; larga?: boolean; children: ReactNode }) {
  const { t } = usePreferencias()
  const ref = useRef<HTMLDialogElement>(null)
  // Selecionar um texto e soltar o mouse fora não pode fechar
  const tocouFora = useRef(false)
  const [perguntando, setPerguntando] = useState(false)
  // O formulário marca quando alguém escreve nele
  const perderia = () => ref.current!.querySelector('form[data-mexeu]') !== null
  const fecha = () => (perderia() ? setPerguntando(true) : ref.current!.close())
  useEffect(() => {
    const janela = ref.current!
    if (janela.open) return
    janela.showModal()
    // Com mouse, já começa no formulário. No celular não, para o teclado não subir sozinho
    if (!matchMedia('(pointer: fine)').matches) return
    const primeiro = [...janela.querySelectorAll<HTMLElement>('form :is(input:not([tabindex="-1"], [type=file]), textarea, button)')].find((campo) => campo.checkVisibility())
    ;(janela.querySelector<HTMLElement>('[data-foco]') ?? primeiro)?.focus()
  }, [])

  return (
    <dialog
      // No React o "close" sobe: fechar a de dentro fecharia também a de fora
      ref={ref}
      aria-label={titulo}
      onClose={(e) => e.target === e.currentTarget && aoFechar()}
      onCancel={(e) => {
        if (e.target !== e.currentTarget || !perderia()) return
        e.preventDefault()
        setPerguntando(true)
      }}
      onPointerDown={(e) => { tocouFora.current = e.target === e.currentTarget }}
      onClick={(e) => tocouFora.current && e.target === e.currentTarget && fecha()}
      className={`janela m-auto max-h-[92svh] w-full ${larga ? 'max-w-4xl' : 'max-w-lg'} overscroll-contain rounded-xl bg-fundo text-tinta backdrop:bg-black/40 backdrop:backdrop-blur-md max-md:mb-0 max-md:max-w-full max-md:rounded-b-none`}
    >
      <div className="p-6 max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="min-w-0 text-3xl break-words">{titulo}</h2>
          <button type="button" className="-mr-2 grid size-12 shrink-0 place-items-center rounded-full transition-colors hover:bg-aba" title={t.agenda.fechar} aria-label={t.agenda.fechar} onClick={fecha}><X size={28} /></button>
        </div>
        {children}
        {perguntando && (
          <Janela titulo={t.formulario.descartarTitulo} aoFechar={() => setPerguntando(false)}>
            <div className="grid gap-2">
              <button type="button" className={`${estiloBotao} justify-center`} onClick={() => setPerguntando(false)}>{t.formulario.continuar}</button>
              <button type="button" className={`${estiloLeve} min-h-12 bg-aba`} onClick={() => ref.current!.close()}>{t.formulario.descartar}</button>
            </div>
          </Janela>
        )}
      </div>
    </dialog>
  )
}
