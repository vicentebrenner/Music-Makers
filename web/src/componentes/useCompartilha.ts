import { Copy, Mail, MessageCircle, Share2 } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import type { AcaoDoItem } from './Acoes'

// Um endereço do site ou, com "texto", só o texto
export type Compartilhado = { titulo: string } & ({ caminho: string; texto?: undefined } | { texto: string; caminho?: undefined })

// No celular, a janela do próprio aparelho. No computador, WhatsApp, e-mail e copiar
export function useCompartilha({ titulo, caminho, texto }: Compartilhado) {
  const { t } = usePreferencias()
  const [copiado, setCopiado] = useState(false)
  const url = location.origin + caminho
  const inteiro = texto ?? `${titulo}\n${url}`
  // Se der erro, a pessoa desistiu
  const noAparelho = 'share' in navigator && matchMedia('(pointer: coarse)').matches ? () => void navigator.share(texto ? { text: texto } : { title: titulo, url }).catch(() => {}) : undefined
  const copia = async () => {
    await navigator.clipboard.writeText(texto ?? url)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2500)
  }
  const itens: AcaoDoItem[] = noAparelho
    ? [[t.publico.compartilhar, Share2, noAparelho]]
    : [
        ['WhatsApp', MessageCircle, () => void open(`https://wa.me/?text=${encodeURIComponent(inteiro)}`, '_blank', 'noopener')],
        [t.publico.email, Mail, () => location.assign(`mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(inteiro)}`)],
        [texto ? t.publico.copiarTexto : t.publico.copiarLink, Copy, () => void copia().catch(() => {})],
      ]
  return { itens, noAparelho, copiado: copiado && (texto ? t.publico.textoCopiado : t.publico.copiado) }
}
