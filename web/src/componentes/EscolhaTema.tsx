import { Monitor, Moon, Smartphone, Sun } from 'lucide-react'
import { usePreferencias } from '../preferencias/contexto'
import { Escolha } from './Escolha'

export function EscolhaTema({ className }: { className?: string }) {
  const { t, temaEscolhido, escolheTema } = usePreferencias()
  const Aparelho = matchMedia('(pointer: coarse)').matches ? Smartphone : Monitor
  return (
    <Escolha
      className={className}
      rotulo={t.config.tema}
      atual={temaEscolhido}
      opcoes={[['sistema', t.config.sistema, Aparelho], ['claro', t.config.claro, Sun], ['escuro', t.config.escuro, Moon]]}
      aoEscolher={escolheTema}
    />
  )
}
