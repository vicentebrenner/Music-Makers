import { useEffect, useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

// Avisa quando um toque rápido, sem formulário, não deu certo
export function Falhou() {
  const { t } = usePreferencias()
  const [texto, setTexto] = useState('')
  useEffect(() => {
    let espera = 0
    const mostra = (e: Event) => {
      clearTimeout(espera)
      setTexto((e as CustomEvent<string>).detail || t.formulario.semConexao)
      espera = window.setTimeout(() => setTexto(''), 6000)
    }
    addEventListener('falhou', mostra)
    return () => {
      clearTimeout(espera)
      removeEventListener('falhou', mostra)
    }
  }, [t])
  return (
    <div role="alert" className="pointer-events-none fixed inset-x-4 bottom-24 z-20 grid justify-items-center md:bottom-8">
      {texto && <p className="surge max-w-md rounded-xl bg-erro px-6 py-3 font-bold text-erro-tinta">{texto}</p>}
    </div>
  )
}
