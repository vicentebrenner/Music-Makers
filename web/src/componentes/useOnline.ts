import { useSyncExternalStore } from 'react'

const ouvir = (avisar: () => void) => {
  addEventListener('online', avisar)
  addEventListener('offline', avisar)
  return () => {
    removeEventListener('online', avisar)
    removeEventListener('offline', avisar)
  }
}

export const useOnline = () => useSyncExternalStore(ouvir, () => navigator.onLine)
