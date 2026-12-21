import { useEffect, useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

// Aparece por alguns segundos cada vez que o número muda
export function Salvo({ vezes }: { vezes: number }) {
  const { t } = usePreferencias()
  const [fechado, setFechado] = useState(0)
  useEffect(() => {
    const espera = setTimeout(() => setFechado(vezes), 3000)
    return () => clearTimeout(espera)
  }, [vezes])
  const visivel = vezes > fechado
  return (
    <p
      role="status"
      className={`fixed bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-full bg-tinta px-6 py-3 font-bold text-fundo transition-[opacity,translate] duration-300 md:bottom-8 ${visivel ? '' : 'pointer-events-none translate-y-6 opacity-0'}`}
    >
      {visivel && t.config.salvo}
    </p>
  )
}
