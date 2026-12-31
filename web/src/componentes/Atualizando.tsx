import { RefreshCw } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { memoria } from '../api/useBusca'
import { usePreferencias } from '../preferencias/contexto'
import { useOnline } from './useOnline'

// Telas que mostraram o que estava no aparelho e ainda esperam a resposta nova (sw.ts)
const esperando = new Map<string, number>()
// O navegador pode encerrar o service worker no meio da espera: o aviso não fica preso na tela
const DESISTE = 60_000

const ouvir = (avisar: () => void) => {
  const tira = (caminho: string) => {
    clearTimeout(esperando.get(caminho))
    esperando.delete(caminho)
    avisar()
  }
  const recebe = ({ data }: MessageEvent<{ caminho: string; chegou: boolean; dados?: unknown }>) => {
    tira(data.caminho)
    if (!data.chegou) esperando.set(data.caminho, window.setTimeout(() => tira(data.caminho), DESISTE))
    // Só troca o que alguma tela já buscou
    else if (data.dados !== undefined) memoria.setQueryData([data.caminho], (antes: unknown) => (antes === undefined ? undefined : data.dados))
    avisar()
  }
  navigator.serviceWorker?.addEventListener('message', recebe)
  return () => navigator.serviceWorker?.removeEventListener('message', recebe)
}

export function Atualizando() {
  const { t } = usePreferencias()
  const espera = useSyncExternalStore(ouvir, () => esperando.size > 0)
  const online = useOnline()
  return (
    <p role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-10 flex justify-center md:bottom-6">
      {espera && online && <span className="flex items-center gap-2 rounded-lg bg-tinta px-4 py-2 text-[15px] font-semibold text-fundo"><RefreshCw size={16} aria-hidden /> {t.atualizando}</span>}
    </p>
  )
}
