import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

// Uma pergunta por vez. O passo fica no histórico, então o voltar do aparelho volta uma pergunta, sem perder o que foi escrito
export function usePassos(total: number) {
  const { state } = useLocation() as { state: { passo?: number } | null }
  const vai = useNavigate()
  // Depois de recarregar, os campos estão vazios: recomeça do primeiro
  const [chegou, setChegou] = useState(0)
  const atual = Math.min(state?.passo ?? 0, chegou, total - 1)
  useEffect(() => {
    if (atual) document.querySelector<HTMLElement>(`[data-passo='${atual}'] :is(input:not([tabindex='-1'], [type=hidden]), button)`)?.focus()
  }, [atual])
  return {
    atual,
    total,
    segue: () => {
      setChegou(Math.max(chegou, atual + 1))
      void vai('.', { state: { passo: atual + 1 } })
    },
    volta: () => void vai('.', { state: { passo: atual - 1 } }),
    // Todos os passos ficam na página, e só o atual aparece
    parte: (n: number) => ({ hidden: n !== atual, 'data-passo': n }),
  }
}

export type Passos = ReturnType<typeof usePassos>
