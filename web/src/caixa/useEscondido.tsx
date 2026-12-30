import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { usePreferencias } from '../preferencias/contexto'

// Esconde os valores, como no app de banco. A escolha fica no aparelho
export function useEscondido() {
  const { t } = usePreferencias()
  const [escondido, setEscondido] = useState(() => localStorage.getItem('valores') === 'escondidos')
  const muda = () => {
    if (escondido) localStorage.removeItem('valores')
    else localStorage.setItem('valores', 'escondidos')
    setEscondido(!escondido)
  }
  return {
    escondido,
    esconde: (valor: string) => (escondido ? '••••' : valor),
    olho: <BotaoIcone nome={escondido ? t.caixa.mostrarValores : t.caixa.esconderValores} Icone={escondido ? EyeOff : Eye} className="relative z-1 -my-2 hover:bg-tinta/10" aoClicar={muda} />,
  }
}
