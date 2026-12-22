import { useEffect, useRef, useState } from 'react'

// Diz se o elemento está na tela, para o movimento não rodar escondido. Quem pediu menos movimento nunca vê "true"
export function useVisivel<T extends Element>() {
  const lugar = useRef<T>(null)
  const [vendo, setVendo] = useState(false)
  useEffect(() => {
    if (!lugar.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const olho = new IntersectionObserver(([item]) => setVendo(item.isIntersecting), { threshold: 0.4 })
    olho.observe(lugar.current)
    return () => olho.disconnect()
  }, [])
  return [lugar, vendo] as const
}
