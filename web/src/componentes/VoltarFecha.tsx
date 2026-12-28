import { useEffect } from 'react'
import { useBlocker } from 'react-router'

const aberta = () => [...document.querySelectorAll<HTMLDialogElement>('.janela[open]')].at(-1)

// O voltar do navegador fecha a janela aberta em vez de sair da tela
export function VoltarFecha() {
  const trava = useBlocker(({ historyAction, currentLocation, nextLocation }) => historyAction === 'POP' && currentLocation.pathname !== nextLocation.pathname && aberta() !== undefined)
  useEffect(() => {
    if (trava.state !== 'blocked') return
    trava.reset()
    const janela = aberta()
    if (janela?.dispatchEvent(new Event('cancel', { cancelable: true }))) janela.close()
  }, [trava])
  return null
}
