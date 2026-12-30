import { Check } from 'lucide-react'
import { useState } from 'react'
import { Palco } from '../componentes/Palco'
import { usePreferencias } from '../preferencias/contexto'

type Props = { rotulo: string; inicial?: string | null; nome: string; foto?: string | null; estilo?: string | null; padrao: '' | 'GRAFITE' }

// Paleta fechada: em todas o texto branco dá leitura. A faixa de cima mostra como a página fica
export function Cores({ rotulo, inicial, nome, foto, estilo, padrao }: Props) {
  const { t } = usePreferencias()
  const [cor, setCor] = useState(inicial || padrao)
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold">{rotulo}</legend>
      <div data-cor={cor} aria-hidden="true"><Palco foto={foto} estilo={estilo} className="mb-3 flex h-32 items-end p-5"><b className="truncate text-2xl">{nome}</b></Palco></div>
      <div className="flex flex-wrap gap-2">
        {Object.entries(t.perfil.cores).filter(([valor]) => valor || !padrao).map(([valor, chamada]) => (
          <button
            key={valor}
            type="button"
            // O próprio botão usa a cor dele, e não a da banda aberta
            data-cor={valor}
            aria-pressed={cor === valor}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-linha bg-aba pr-3 pl-1.5 text-[15px] font-semibold aria-pressed:border-transparent aria-pressed:ring-2 aria-pressed:ring-tinta"
            onClick={() => setCor(valor)}
          >
            <span className="grid size-8 place-items-center rounded-md bg-(--cor) text-white">{cor === valor && <Check size={18} />}</span> {chamada}
          </button>
        ))}
      </div>
      <input type="hidden" name="cor" value={cor} />
    </fieldset>
  )
}
