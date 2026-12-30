import { useLayoutEffect } from 'react'

// A tela inteira na cor da banda. Sem cor escolhida, fica a do tema
export function useCor(cor?: string | null) {
  useLayoutEffect(() => {
    if (!cor) return
    const raiz = document.documentElement
    raiz.dataset.cor = cor
    return () => { delete raiz.dataset.cor }
  }, [cor])
}
