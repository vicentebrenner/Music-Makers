import './vitrine.css'
import { Music, Music2, Music3 } from 'lucide-react'
import type { CSSProperties } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const instrumentos = ['gaita', 'violao', 'bateria', 'guitarra']
const desenhos = [Music, Music2, Music3]
// Onde cada nota cai, quanto tempo leva e o tamanho
const notas = [[7, 26, 34], [20, 34, 22], [36, 29, 28], [52, 38, 20], [66, 27, 36], [80, 33, 24], [92, 30, 30]]

// O lado colorido das páginas de conta. Fica parado enquanto o formulário rola
export function Vitrine() {
  const { tema, t } = usePreferencias()
  return (
    <div className="vitrine sticky top-3 m-3 grid h-[calc(100svh-1.5rem)] place-content-center overflow-clip rounded-secao bg-destaque text-destaque-tinta transition-colors duration-500 max-lg:hidden" aria-hidden="true">
      {notas.map(([x, tempo, tamanho], i) => {
        const Nota = desenhos[i % 3]
        return <Nota key={x} size={tamanho} className="nota" style={{ left: `${x}%`, '--tempo': `${tempo}s`, '--onde': (i * 3) % 7 } as CSSProperties} />
      })}
      <div className="reveza grid w-[min(40vw,640px)] px-6">
        {instrumentos.map((nome, i) => <img key={nome} src={`/instrumentos/${nome}-${tema}.webp`} alt="" width={852} height={571} loading="lazy" style={{ '--n': i } as CSSProperties} />)}
      </div>
      <p className="mx-auto mt-6 max-w-[16ch] text-center text-[clamp(1.5rem,2.4vw,2.25rem)] leading-tight font-[850] tracking-tight">{t.inicio.titulo}</p>
    </div>
  )
}
