import { EllipsisVertical, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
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
      <Menu alvo={alvo} itens={itens} className={className} />
    </>
  )
}

export function Menu({ alvo, itens, className = '' }: { alvo: string; itens: AcaoDoItem[]; className?: string }) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button ref={botao} type="button" className={`${estiloIcone} md:hidden ${className}`} aria-haspopup="listbox" aria-expanded={aberto} aria-label={`${t.opcoes}: ${alvo}`} title={t.opcoes} onClick={() => setAberto(true)}>
        <EllipsisVertical size={20} />
      </button>
      {aberto && (
        <Lista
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
