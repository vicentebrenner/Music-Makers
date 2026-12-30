import { useId, useState, type ComponentProps } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { Campo } from './Formulario'

type Props<T> = Omit<ComponentProps<typeof Campo>, 'value' | 'onChange'> & {
  value: string
  opcoes: T[]
  // O texto da opção e o detalhe à direita
  mostra: (opcao: T) => [string, string]
  aoDigitar: (texto: string) => void
  aoEscolher: (opcao: T) => void
}

// A lista cheia, com seis opções
const ALTURA = 290

export function CampoSugestao<T>({ opcoes, mostra, aoDigitar, aoEscolher, onBlur, ...props }: Props<T>) {
  const { t } = usePreferencias()
  const id = useId()
  const [aberta, setAberta] = useState(false)
  const [marcada, setMarcada] = useState(0)
  const [sobe, setSobe] = useState(false)
  const visiveis = aberta ? opcoes : []
  const atual = Math.min(marcada, visiveis.length - 1)

  const escolhe = (opcao: T) => {
    aoEscolher(opcao)
    setAberta(false)
  }

  return (
    <div className="relative">
      <Campo
        {...props}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={visiveis.length > 0}
        aria-controls={`${id}-lista`}
        aria-activedescendant={visiveis.length > 0 ? `${id}-${atual}` : undefined}
        onBlur={(e) => {
          setAberta(false)
          onBlur?.(e)
        }}
        onChange={(e) => {
          // Sem espaço embaixo, a lista abre para cima, como a do Estado
          const campo = e.target.getBoundingClientRect()
          const fim = Math.min(innerHeight, e.target.closest('dialog')?.getBoundingClientRect().bottom ?? Infinity)
          setSobe(fim - campo.bottom < ALTURA && campo.top > ALTURA)
          aoDigitar(e.target.value)
          setMarcada(0)
          setAberta(true)
        }}
        onKeyDown={(e) => {
          if (visiveis.length === 0) return
          if (e.key === 'Escape') setAberta(false)
          else if (e.key === 'Enter') escolhe(visiveis[atual])
          else if (e.key === 'ArrowDown') setMarcada((atual + 1) % visiveis.length)
          else if (e.key === 'ArrowUp') setMarcada((atual + visiveis.length - 1) % visiveis.length)
          else return
          e.preventDefault()
        }}
      />
      <ul id={`${id}-lista`} role="listbox" aria-label={t.perfil.sugestoes} hidden={visiveis.length === 0} className={`absolute inset-x-0 z-20 rounded-lg border border-linha bg-fundo p-1 text-tinta shadow-xl ${sobe ? 'bottom-[3.5rem]' : 'top-[5.5rem]'}`}>
        {visiveis.map((opcao, i) => {
          const [texto, detalhe] = mostra(opcao)
          return (
            <li
              key={i}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === atual}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 font-semibold hover:bg-aba aria-selected:bg-aba"
              // Antes do toque terminar, para o campo não perder o foco
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => escolhe(opcao)}
            >
              <span className="min-w-0 truncate">{texto}</span> <span className="max-w-1/2 shrink-0 truncate text-suave">{detalhe}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
