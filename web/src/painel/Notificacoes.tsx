import { useEffect, useState } from 'react'
import { api } from '../api/cliente'
import { estiloBotao } from '../componentes/estilos'
import { usePreferencias } from '../preferencias/contexto'
import { desligaNotificacoes, inscricao, suporta } from './push'

export function Notificacoes() {
  const { t } = usePreferencias()
  const [ligada, setLigada] = useState<boolean>()
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (suporta()) void inscricao().then((atual) => setLigada(atual !== null), () => setLigada(false))
  }, [])

  if (!suporta()) return <p className="text-suave">{t.config.notificacoesSemSuporte}</p>
  if (ligada === undefined) return null

  const liga = async () => {
    setErro('')
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setErro(t.config.notificacoesNegadas)
      const { chave } = await api<{ chave: string }>('GET', '/push/chave')
      const registro = await navigator.serviceWorker.ready
      const bytes = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
      const nova = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes })
      await api('POST', '/push', nova.toJSON())
      setLigada(true)
    } catch {
      setErro(t.formulario.semConexao)
    }
  }
  const desliga = async () => {
    await desligaNotificacoes()
    setLigada(false)
  }

  return (
    <>
      <button className={estiloBotao} onClick={ligada ? desliga : liga}>{ligada ? t.config.desligarNotificacoes : t.config.ligarNotificacoes}</button>
      {erro && <p role="alert" className="mt-3 text-[15px] text-suave">{erro}</p>}
    </>
  )
}
