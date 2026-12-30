import { ArrowRight, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Negociacao } from '../api/cliente'
import { Menu } from '../componentes/Acoes'
import { usePreferencias } from '../preferencias/contexto'
import { ETAPAS, type Etapa } from './etapas'

// Para o toque, o teclado e o leitor de tela. No computador também dá para arrastar
export function Mover({ negociacao, aoMover, className, children }: { negociacao: Negociacao; aoMover: (etapa: Etapa) => void; className: string; children: ReactNode }) {
  const { t } = usePreferencias()
  const outras: Etapa[] = [...ETAPAS, 'PERDIDA']
  return (
    <Menu
      alvo={`${t.negociacoes.mover}: ${negociacao.titulo}`}
      className={className}
      conteudo={children}
      itens={outras.filter((etapa) => etapa !== negociacao.etapa).map((etapa) => [t.negociacoes.etapas[etapa], etapa === 'PERDIDA' ? X : ArrowRight, () => aoMover(etapa)])}
    />
  )
}
