import { useOutletContext } from 'react-router'
import type { MinhaBanda, Modulo } from '../api/cliente'

export type ValorBanda = {
  // undefined: a pessoa ainda não está em nenhuma
  banda: MinhaBanda | undefined
  bandas: MinhaBanda[]
  escolhe: (id: number) => void
  pode: (modulo: Modulo) => boolean
}

export const useBanda = () => useOutletContext<ValorBanda>()
