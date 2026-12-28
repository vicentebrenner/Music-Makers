import { ChevronDown } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { estiloCampo } from './estilos'
import { Lista, type Item } from './Lista'

export type { Item }

type Props = {
  rotulo: string
  itens: Item[]
  name?: string
  inicial?: string
  valor?: string
  aoMudar?: (valor: string) => void
  // No campo estreito aparece só o valor (RS), e na lista o nome inteiro
  curto?: boolean
}

export function Opcoes({ rotulo, itens, name, inicial = '', valor, aoMudar, curto }: Props) {
  const { t } = usePreferencias()
  const id = useId()
  const botao = useRef<HTMLButtonElement>(null)
  const [escolhido, setEscolhido] = useState(inicial)
  const [aberta, setAberta] = useState(false)
  const atual = valor ?? escolhido
  const item = itens.find((i) => i.valor === atual)
  const texto = item && (curto ? item.valor : item.nome)
  const mostra = texto ?? (curto ? 'UF' : t.dataHora.escolher)

  return (
    <div className="relative min-w-0">
      <span id={id} className="mb-1.5 block font-semibold">{rotulo}</span>
      {/* Leva o valor no envio e deixa o formulário inválido enquanto nada foi escolhido */}
      {name && <input className="peer pointer-events-none absolute bottom-0 w-full opacity-0" tabIndex={-1} aria-hidden="true" required name={name} value={item ? atual : ''} onChange={() => {}} onFocus={() => botao.current?.focus()} />}
      <button
        ref={botao}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={aberta}
        aria-label={`${rotulo}: ${mostra}`}
        className={`${estiloCampo} flex items-center gap-2 text-left font-medium group-data-tentou/form:peer-invalid:border-erro-tinta`}
        onClick={() => setAberta(true)}
      >
        {item?.icone}
        <span className={`min-w-0 flex-1 truncate ${texto ? '' : 'text-suave'}`}>{mostra}</span>
        <ChevronDown size={18} className={`shrink-0 text-suave transition-transform ${aberta ? 'rotate-180' : ''}`} />
      </button>
      {aberta && (
        <Lista
          ancora={botao}
          rotulo={rotulo}
          itens={itens}
          atual={atual}
          aoEscolher={(novo) => {
            setEscolhido(novo)
            aoMudar?.(novo)
          }}
          aoFechar={() => setAberta(false)}
        />
      )}
    </div>
  )
}
