import { EllipsisVertical, type LucideIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoIcone } from './BotaoIcone'
import { estiloIcone } from './estilos'
import { Lista } from './Lista'

export type AcaoDoItem = [nome: string, Icone: LucideIcon, aoClicar: () => void]

// No computador, um ícone para cada ação. No celular, tudo atrás dos três pontos
export function Acoes({ alvo, itens, className = '' }: { alvo: string; itens: AcaoDoItem[]; className?: string }) {
  return (
    <>
      <div className={`flex max-md:hidden ${className}`}>
        {itens.map(([nome, Icone, aoClicar]) => <BotaoIcone key={nome} nome={nome} alvo={alvo} Icone={Icone} aoClicar={aoClicar} />)}
      </div>
      <Menu alvo={alvo} itens={itens} className={`md:hidden ${className}`} />
    </>
  )
}

// Com "conteudo", o botão tem texto e o estilo de quem chamou; sem ele, são os três pontos
export function Menu({ alvo, itens, className = 'md:hidden', conteudo }: { alvo: string; itens: AcaoDoItem[]; className?: string; conteudo?: ReactNode }) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button ref={botao} type="button" className={conteudo ? className : `${estiloIcone} ${className}`} aria-haspopup="menu" aria-expanded={aberto} aria-label={conteudo ? undefined : `${t.opcoes}: ${alvo}`} title={conteudo ? undefined : t.opcoes} onClick={() => setAberto(true)}>
        {conteudo ?? <EllipsisVertical size={20} />}
      </button>
      {aberto && (
        <Lista
          menu
          ancora={botao}
          rotulo={alvo}
          itens={itens.map(([nome, Icone]) => ({ valor: nome, nome, icone: <Icone size={20} className="shrink-0" /> }))}
          aoEscolher={(escolhida) => itens.find(([nome]) => nome === escolhida)![2]()}
          aoFechar={() => setAberto(false)}
        />
      )}
    </>
  )
}
