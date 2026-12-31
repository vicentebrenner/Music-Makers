import { WifiOff } from 'lucide-react'
import { usePreferencias } from '../preferencias/contexto'
import { useOnline } from './useOnline'

export function SemInternet() {
  const { t } = usePreferencias()
  if (useOnline()) return null
  return (
    <p role="status" className="mb-6 flex items-center gap-3 rounded-xl bg-aba p-4 text-[15px] font-semibold">
      <WifiOff className="shrink-0" size={20} aria-hidden />
      {t.semInternet}
    </p>
  )
}
