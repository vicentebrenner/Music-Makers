import { Star } from 'lucide-react'

// Só mostra. Quem lê por voz ouve "4 de 5"
export function Estrelas({ nota, rotulo, tamanho = 20 }: { nota: number; rotulo: string; tamanho?: number }) {
  return (
    <span role="img" aria-label={rotulo} className="inline-flex gap-0.5 text-marca">
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={tamanho} className={n <= nota ? 'fill-current' : 'opacity-40'} aria-hidden="true" />)}
    </span>
  )
}
