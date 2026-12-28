import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { estiloPequeno } from './Compartilhar'
import { Campo } from './Formulario'

type Props = { rotulo: string; name: string; raiz: '/m/' | '/b/'; inicial?: string | null; required?: boolean }

// O fim do endereço da página, com o endereço inteiro embaixo para copiar
export function CampoEndereco({ rotulo, name, raiz, inicial, required }: Props) {
  const { t } = usePreferencias()
  const [valor, setValor] = useState(inicial ?? '')
  const [copiado, setCopiado] = useState(false)
  const inteiro = location.host + raiz + valor.trim().toLowerCase()
  const copia = () =>
    navigator.clipboard.writeText(`${location.protocol}//${inteiro}`).then(() => {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    }, () => {})
  return (
    <div className="min-w-0">
      <Campo rotulo={rotulo} name={name} autoCapitalize="none" minLength={3} maxLength={30} required={required} value={valor} onChange={(e) => setValor(e.target.value)} />
      {valor.trim() && (
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="min-w-0 text-[15px] break-all text-suave">{inteiro}</span>
          <button type="button" className={estiloPequeno} onClick={copia}>{copiado ? <Check size={17} /> : <Copy size={17} />} <span aria-live="polite">{copiado ? t.config.copiado : t.config.copiar}</span></button>
        </div>
      )}
    </div>
  )
}
