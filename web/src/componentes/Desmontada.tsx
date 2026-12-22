import './desmontada.css'
import { usePreferencias } from '../preferencias/contexto'

// A gaita em três partes soltas, para as telas de erro
export function Desmontada() {
  const { tema } = usePreferencias()
  return (
    <div className="desmontada" aria-hidden="true">
      {['teclado', 'fole', 'baixos'].map((parte) => (
        <img key={parte} className={parte} src={`/gaita-${tema}.webp`} alt="" width={852} height={571} />
      ))}
    </div>
  )
}
