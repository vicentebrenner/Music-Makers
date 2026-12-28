import { Check, Share2 } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

export const estiloPequeno = 'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-bold transition-opacity hover:opacity-75'

// Compartilha um endereço do site ou, com "texto", só o texto
type Props = { titulo: string; nome?: string; className?: string } & ({ caminho: string; texto?: undefined } | { texto: string; caminho?: undefined })

export function Compartilhar({ titulo, caminho, texto, nome, className = `${estiloPequeno} bg-aba` }: Props) {
  const { t } = usePreferencias()
  const [copiado, setCopiado] = useState(false)

  const compartilha = async () => {
    const url = location.origin + caminho
    const dados = texto ? { text: texto } : { title: titulo, url }
    try {
      // No computador, copiar o link é mais útil que a janela do sistema
      if ('share' in navigator && matchMedia('(pointer: coarse)').matches) return await navigator.share(dados)
      await navigator.clipboard.writeText(texto ?? url)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      // A pessoa desistiu de compartilhar
    }
  }

  return (
    <button className={className} onClick={compartilha}>
      {copiado ? <Check size={17} /> : <Share2 size={17} />} <span aria-live="polite">{copiado ? (texto ? t.publico.textoCopiado : t.publico.copiado) : (nome ?? t.publico.compartilhar)}</span>
    </button>
  )
}
