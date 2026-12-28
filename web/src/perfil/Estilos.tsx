import { useState } from 'react'
import { Campo } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { estiloEscolha } from '../componentes/estilos'

const comuns = ['Sertanejo', 'Pagode', 'Rock', 'Gaúcha', 'Bandinha', 'Gospel', 'Forró', 'MPB', 'Samba', 'Pop', 'Funk']

// Vai como texto, separado por vírgula. Estilo antigo, fora da lista, continua aparecendo marcado
export function Estilos({ name, inicial, obrigatorio, maximo }: { name: string; inicial?: string | null; obrigatorio?: boolean; maximo: number }) {
  const { t } = usePreferencias()
  const [doPerfil] = useState(() => inicial?.split(',').map((e) => e.trim()).filter(Boolean) ?? [])
  const [marcados, setMarcados] = useState(doPerfil)
  const [outro, setOutro] = useState<string>()
  const lista = [...new Set([...comuns, ...doPerfil])]
  const valor = [...marcados, outro?.trim()].filter(Boolean).join(', ')

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{t.perfil.estilo}</legend>
      <div className="flex flex-wrap gap-2">
        {lista.map((estilo) => (
          <button
            key={estilo}
            type="button"
            aria-pressed={marcados.includes(estilo)}
            className={estiloEscolha}
            onClick={() => setMarcados(marcados.includes(estilo) ? marcados.filter((m) => m !== estilo) : [...marcados, estilo])}
          >
            {estilo}
          </button>
        ))}
        <button type="button" aria-pressed={outro !== undefined} className={estiloEscolha} onClick={() => setOutro(outro === undefined ? '' : undefined)}>{t.perfil.outroEstilo}</button>
      </div>
      {outro !== undefined && <div className="surge mt-3"><Campo rotulo={t.perfil.qualEstilo} maxLength={40} value={outro} onChange={(e) => setOutro(e.target.value)} /></div>}
      <input className="sr-only" tabIndex={-1} aria-hidden="true" required={obrigatorio} name={name} value={valor.slice(0, maximo)} onChange={() => {}} />
    </fieldset>
  )
}
