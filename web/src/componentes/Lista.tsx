import { Check, Search } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { semAcento } from '../repertorio/tempo'
import { estiloCampo } from './estilos'
import { Suspenso } from './Suspenso'

export type Item = { valor: string; nome: string; detalhe?: string; icone?: ReactNode; separa?: boolean }

const COM_BUSCA = 12

type Props = { ancora: RefObject<HTMLElement | null>; rotulo: string; itens: Item[]; atual?: string; menu?: boolean; aoEscolher: (valor: string) => void; aoFechar: () => void }

// Com "menu", os itens são ações, e não opções de um campo
export function Lista({ aoFechar, ancora, rotulo, ...props }: Props) {
  return (
    <Suspenso ancora={ancora} rotulo={rotulo} aoFechar={aoFechar}>
      <Itens {...props} rotulo={rotulo} />
    </Suspenso>
  )
}

function Itens({ rotulo, itens, atual, menu, aoEscolher }: Omit<Props, 'ancora' | 'aoFechar'>) {
  const { t } = usePreferencias()
  const id = useId()
  const [busca, setBusca] = useState('')
  const [marcado, setMarcado] = useState(() => Math.max(0, itens.findIndex((i) => i.valor === atual)))
  const lista = useRef<HTMLUListElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const temBusca = itens.length > COM_BUSCA
  const termo = semAcento(busca.trim())
  const visiveis = termo ? itens.filter((i) => semAcento(i.nome).includes(termo) || semAcento(i.valor) === termo) : itens

  useEffect(() => {
    // No celular o teclado cobriria a lista: só abre se a pessoa tocar na busca
    const alvo = campo.current && matchMedia('(pointer: fine)').matches ? campo.current : lista.current
    alvo?.focus()
  }, [])
  useEffect(() => {
    lista.current?.children[marcado]?.scrollIntoView({ block: 'nearest' })
  }, [marcado])

  const escolhe = (item?: Item) => {
    if (!item) return
    lista.current?.closest('dialog')?.close()
    aoEscolher(item.valor)
  }
  const aoTeclar = (e: KeyboardEvent) => {
    const ultimo = visiveis.length - 1
    if (e.key === 'Enter' || (e.key === ' ' && e.currentTarget === lista.current)) escolhe(visiveis[marcado])
    else if (e.key === 'ArrowDown') setMarcado(Math.min(ultimo, marcado + 1))
    else if (e.key === 'ArrowUp') setMarcado(Math.max(0, marcado - 1))
    else if (e.key === 'Home') setMarcado(0)
    else if (e.key === 'End') setMarcado(ultimo)
    else if (e.key.length === 1 && e.currentTarget === lista.current) {
      const achou = [...visiveis.slice(marcado + 1), ...visiveis].find((i) => semAcento(i.nome).startsWith(semAcento(e.key)))
      if (achou) setMarcado(visiveis.indexOf(achou))
    } else return
    e.preventDefault()
  }
  const ativo = visiveis.length ? `${id}-${marcado}` : undefined

  return (
    <>
      {temBusca && (
        <div className="sticky top-0 z-10 mb-2 bg-fundo">
          <Search size={18} className="pointer-events-none absolute inset-y-0 left-4 my-auto text-suave" />
          <input
            ref={campo}
            type="search"
            role="combobox"
            aria-expanded="true"
            aria-controls={`${id}-lista`}
            aria-activedescendant={ativo}
            aria-label={t.formulario.buscar}
            placeholder={t.formulario.buscar}
            className={`${estiloCampo} !bg-aba pl-11`}
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value)
              setMarcado(0)
            }}
            onKeyDown={aoTeclar}
          />
        </div>
      )}
      <ul ref={lista} id={`${id}-lista`} role={menu ? 'menu' : 'listbox'} aria-label={rotulo} aria-activedescendant={ativo} tabIndex={0} className="grid grid-cols-1 gap-0.5 outline-none" onKeyDown={aoTeclar}>
        {visiveis.map((item, i) => (
          <li
            key={item.valor}
            id={`${id}-${i}`}
            role={menu ? 'menuitem' : 'option'}
            aria-selected={menu ? undefined : item.valor === atual}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 font-semibold max-md:min-h-13 ${i === marcado ? 'bg-aba' : ''} ${item.separa ? 'mt-1 rounded-t-none border-t-2 border-aba' : ''}`}
            // A lista que abre embaixo do mouse parado também avisa: só vale se ele andou
            onPointerMove={(e) => i !== marcado && (e.movementX || e.movementY) && setMarcado(i)}
            onClick={() => escolhe(item)}
          >
            {item.icone}
            <span className="min-w-0 flex-1 break-words">{item.nome}</span>
            {item.detalhe && <span className="text-suave">{item.detalhe}</span>}
            {item.valor === atual && <Check size={18} className="shrink-0" />}
          </li>
        ))}
      </ul>
      {visiveis.length === 0 && <p className="px-3 py-4 text-suave">{t.formulario.nada}</p>}
    </>
  )
}
