import { useState } from 'react'
import { Campo } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'

// Mais baixa que o cartão do instrumento, e sem ícone
const estiloEtiqueta = 'min-h-10 rounded-md border border-linha bg-aba px-3 text-[15px] font-semibold transition-colors aria-pressed:border-transparent aria-pressed:bg-botao aria-pressed:text-botao-tinta max-md:min-h-11'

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
            className={estiloEtiqueta}
            onClick={() => setMarcados(marcados.includes(estilo) ? marcados.filter((m) => m !== estilo) : [...marcados, estilo])}
          >
            {estilo}
          </button>
        ))}
        <button type="button" aria-pressed={outro !== undefined} className={estiloEtiqueta} onClick={() => setOutro(outro === undefined ? '' : undefined)}>{t.perfil.outroEstilo}</button>
      </div>
      {outro !== undefined && <div className="surge mt-3"><Campo rotulo={t.perfil.qualEstilo} maxLength={40} value={outro} onChange={(e) => setOutro(e.target.value)} /></div>}
      <input className="sr-only" inputMode="none" tabIndex={-1} aria-hidden="true" required={obrigatorio} name={name} value={valor.slice(0, maximo)} onChange={() => {}} />
    </fieldset>
  )
}
