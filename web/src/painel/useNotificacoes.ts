import { useEffect, useState } from 'react'
import { api } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { desligaNotificacoes, inscricao, suporta } from './push'

// Notificações deste aparelho. "ligada" fica vazia até descobrir
export function useNotificacoes() {
  const { t } = usePreferencias()
  const [ligada, setLigada] = useState<boolean>()
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (suporta()) void inscricao().then((atual) => setLigada(atual !== null), () => setLigada(false))
  }, [])

  const liga = async () => {
    setErro('')
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        setErro(t.config.notificacoesNegadas)
        return false
      }
      const { chave } = await api<{ chave: string }>('GET', '/push/chave')
      const registro = await navigator.serviceWorker.ready
      const bytes = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
      const nova = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
      await api('POST', '/push', nova.toJSON())
      setLigada(true)
      return true
    } catch {
      setErro(t.formulario.semConexao)
      return false
    }
  }
  const desliga = async () => {
    await desligaNotificacoes()
    setLigada(false)
  }
  return { ligada, erro, liga, desliga }
}
