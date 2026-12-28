import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { usePreferencias } from '../preferencias/contexto'

export function Voltar({ para, nome }: { para: string; nome: string }) {
  const { t } = usePreferencias()
  return (
    <Link to={para} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-aba pr-5 pl-4 font-bold transition-colors hover:bg-[color-mix(in_srgb,var(--aba),var(--tinta)_10%)]" aria-label={`${t.voltarPara} ${nome}`}>
      <ArrowLeft size={18} /> {nome}
    </Link>
  )
}
