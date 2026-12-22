import { Check } from 'lucide-react'
import type { Combina as Dados } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'

export function Combina({ dados: { percentual, motivos } }: { dados: Dados }) {
  const { t } = usePreferencias()
  // Mesma cidade já diz que o estado é o mesmo
  const visiveis = motivos.filter((m) => m !== 'ESTADO' || !motivos.includes('CIDADE'))
  if (visiveis.length === 0) return null
  return (
    <ul className="mt-3 flex flex-wrap items-center gap-1.5 text-[15px] font-semibold">
      <li className="mr-1.5 flex items-baseline gap-1.5"><b className="text-3xl leading-none font-[850] tracking-tight">{percentual}%</b> {t.vagas.combina}</li>
      {visiveis.map((m) => (
        <li key={m} className="flex items-center gap-1 rounded-full bg-fundo px-3 py-1"><Check size={16} /> {t.vagas.motivos[m]}</li>
      ))}
    </ul>
  )
}
