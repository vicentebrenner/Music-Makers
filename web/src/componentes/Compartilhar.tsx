import { Check, Share2 } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

export function Compartilhar({ titulo, caminho, className = 'bg-aba' }: { titulo: string; caminho: string; className?: string }) {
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
    <button className={`inline-flex min-h-12 items-center gap-2 rounded-full px-5 font-bold ${className}`} onClick={compartilha}>
      {copiado ? <Check size={20} /> : <Share2 size={20} />} <span aria-live="polite">{copiado ? t.publico.copiado : t.publico.compartilhar}</span>
    </button>
  )
}
