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

// A cor da banda no papel não muda com o tema. Sem cor escolhida, o azul do app
export const corDoPapel = (cor?: string | null) => (cor && getComputedStyle(document.documentElement).getPropertyValue('--cor').trim()) || '#1f4e8c'
