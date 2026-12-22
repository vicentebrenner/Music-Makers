import type { LucideIcon } from 'lucide-react'
import { estiloIcone } from './estilos'

type Props = { nome: string; alvo?: string; Icone: LucideIcon; className?: string; aoClicar: () => void }

// O nome aparece ao passar o mouse; o alvo diz ao leitor de tela de qual item se trata
export function BotaoIcone({ nome, alvo, Icone, className = '', aoClicar }: Props) {
  return (
    <button type="button" className={`${estiloIcone} ${className}`} title={nome} aria-label={alvo ? `${nome}: ${alvo}` : nome} onClick={aoClicar}>
      <Icone size={18} />
    </button>
  )
}
