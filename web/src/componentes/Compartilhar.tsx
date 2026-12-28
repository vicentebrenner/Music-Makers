import { Check, Share2 } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

export const estiloPequeno = 'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-bold transition-opacity hover:opacity-75'

export function Compartilhar({ titulo, caminho, className = `${estiloPequeno} bg-aba` }: { titulo: string; caminho: string; className?: string }) {
  const { t } = usePreferencias()
  const [copiado, setCopiado] = useState(false)

  const compartilha = async () => {
    const url = location.origin + caminho
    try {
      // No computador, copiar o link é mais útil que a janela do sistema
      if ('share' in navigator && matchMedia('(pointer: coarse)').matches) return await navigator.share({ title: titulo, url })
      await navigator.clipboard.writeText(url)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      // A pessoa desistiu de compartilhar
    }
  }

  return (
    <button className={className} onClick={compartilha}>
      {copiado ? <Check size={17} /> : <Share2 size={17} />} <span aria-live="polite">{copiado ? t.publico.copiado : t.publico.compartilhar}</span>
    </button>
  )
}
