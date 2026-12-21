import { WifiOff } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const ouvir = (avisar: () => void) => {
  addEventListener('online', avisar)
  addEventListener('offline', avisar)
  return () => {
    removeEventListener('online', avisar)
    removeEventListener('offline', avisar)
  }
}

export function SemInternet() {
  const { t } = usePreferencias()
  const online = useSyncExternalStore(ouvir, () => navigator.onLine)
  if (online) return null
  return (
    <p role="status" className="mb-6 flex items-center gap-3 rounded-3xl bg-aba p-4 text-[15px] font-semibold">
      <WifiOff className="shrink-0" size={20} aria-hidden />
      {t.semInternet}
    </p>
  )
}
