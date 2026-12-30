import { Check } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

export function CorDaBanda({ inicial }: { inicial?: string | null }) {
  const { t } = usePreferencias()
  const [cor, setCor] = useState(inicial ?? '')
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{t.perfil.cor}</legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(t.perfil.cores).map(([valor, nome]) => (
          <button
            key={valor}
            type="button"
            // O próprio botão usa a cor dele, e não a da banda aberta
            data-cor={valor}
            aria-pressed={cor === valor}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-linha bg-aba pr-3 pl-1.5 text-[15px] font-semibold aria-pressed:border-transparent aria-pressed:ring-2 aria-pressed:ring-tinta"
            onClick={() => setCor(valor)}
          >
            <span className="grid size-8 place-items-center rounded-md bg-(--cor) text-white">{cor === valor && <Check size={18} />}</span> {nome}
          </button>
        ))}
      </div>
      <input type="hidden" name="cor" value={cor} />
    </fieldset>
  )
}
