import { RotateCw, Smartphone } from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { usePreferencias } from '../preferencias/contexto'

// Só celular deitado: o tablet é mais alto, e o teclado aberto não chega nesta proporção
const deitado = matchMedia('(pointer: coarse) and (min-aspect-ratio: 13/9) and (max-height: 500px)')
const ouve = (muda: () => void) => {
  deitado.addEventListener('change', muda)
  return () => deitado.removeEventListener('change', muda)
}

// O iPhone e o navegador do celular não obedecem à trava do app instalado
export function EmPe() {
  return useSyncExternalStore(ouve, () => deitado.matches) && <Aviso />
}

function Aviso() {
  const { t } = usePreferencias()
  const ref = useRef<HTMLDialogElement>(null)
  // Como janela, fica por cima até das outras janelas
  useEffect(() => {
    const janela = ref.current!
    if (!janela.open) janela.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-label={t.virar.titulo} onCancel={(e) => e.preventDefault()} className="m-0 size-full max-h-none max-w-none bg-fundo text-tinta open:grid open:place-content-center open:justify-items-center open:gap-3 open:text-center">
      <span className="relative"><Smartphone size={56} aria-hidden="true" /><RotateCw size={24} className="absolute -right-6 bottom-0 text-marca" aria-hidden="true" /></span>
      <p className="text-2xl font-extrabold tracking-tight">{t.virar.titulo}</p>
      <p className="text-suave">{t.virar.texto}</p>
    </dialog>
  )
}
