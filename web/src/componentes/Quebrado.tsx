import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const instrumentos = ['gaita', 'violao', 'bateria', 'guitarra']

// Um instrumento quebrado por abertura, sem repetir o da última vez
function sorteia() {
  const escolhe = (lista: string[]) => lista[Math.floor(Math.random() * lista.length)]
  try {
    const nome = escolhe(instrumentos.filter((i) => i !== localStorage.getItem('quebrado')))
    localStorage.setItem('quebrado', nome)
    return nome
  } catch {
    // Navegador sem armazenamento: pode repetir
    return escolhe(instrumentos)
  }
}

export function Quebrado() {
  const { tema } = usePreferencias()
  const [nome] = useState(sorteia)
  return <img className="w-[min(480px,84vw)]" src={`/instrumentos/${nome}-quebrado-${tema}.webp`} alt="" width={852} height={571} />
}
