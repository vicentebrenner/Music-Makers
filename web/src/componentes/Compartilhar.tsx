import { Check, Share2 } from 'lucide-react'
import { usePreferencias } from '../preferencias/contexto'
import { Menu } from './Acoes'
import { useCompartilha, type Compartilhado } from './useCompartilha'

export const estiloPequeno = 'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-4 text-[15px] font-bold transition-opacity hover:opacity-75'

export function Compartilhar({ className = `${estiloPequeno} bg-aba`, ...oque }: Compartilhado & { className?: string }) {
  const { t } = usePreferencias()
  const { itens, noAparelho, copiado } = useCompartilha(oque)
  const conteudo = <>{copiado ? <Check size={17} /> : <Share2 size={17} />} <span aria-live="polite">{copiado || t.publico.compartilhar}</span></>
  if (noAparelho) return <button className={className} onClick={noAparelho}>{conteudo}</button>
  return <Menu alvo={t.publico.compartilhar} itens={itens} className={className} conteudo={conteudo} />
}
