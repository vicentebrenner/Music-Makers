import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { estados } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { semAcento } from '../repertorio/tempo'
import { Campo, Opcoes } from './Formulario'

const MOSTRA = 6
type Cidade = { nome: string; uf: string }

// Todas as cidades do Brasil (IBGE), guardadas no próprio site. Só baixa quando alguém vai preencher
const busca = () =>
  fetch('/cidades.json')
    .then((r) => r.json() as Promise<Record<string, string[]>>)
    .then((porEstado) => Object.entries(porEstado).flatMap(([uf, nomes]) => nomes.map((nome): Cidade => ({ nome, uf }))))

export function CidadeEstado({ cidade, estado }: { cidade?: string | null; estado?: string | null }) {
  const { t } = usePreferencias()
  const id = useId()
  const [nome, setNome] = useState(cidade ?? '')
  const [uf, setUf] = useState(estado ?? '')
  const [usado, setUsado] = useState(false)
  const [aberta, setAberta] = useState(false)
  const [marcada, setMarcada] = useState(0)
  const { data: cidades } = useQuery({ queryKey: ['cidades'], queryFn: busca, enabled: usado, staleTime: Infinity })

  const termo = semAcento(nome.trim())
  const achadas = aberta && termo.length > 1 ? (cidades ?? []).filter((c) => semAcento(c.nome).startsWith(termo)) : []
  // As do estado já escolhido vêm antes, e "Porto Alegre" antes de "Porto Alegre do Norte"
  const sugestoes = achadas.sort((a, b) => Number(b.uf === uf) - Number(a.uf === uf) || a.nome.length - b.nome.length).slice(0, MOSTRA)

  const escolhe = (c: Cidade) => {
    setNome(c.nome)
    setUf(c.uf)
    setAberta(false)
  }
  // Quem digita "porto alegre" e não toca na lista também fica com o nome certo
  const arruma = () => {
    setAberta(false)
    const iguais = (cidades ?? []).filter((c) => semAcento(c.nome) === termo)
    const certa = iguais.find((c) => c.uf === uf) ?? (iguais.length === 1 && !uf ? iguais[0] : undefined)
    if (certa) escolhe(certa)
  }

  return (
    <div className="grid grid-cols-[1fr_110px] gap-3">
      <div className="relative">
        <Campo
          rotulo={t.perfil.cidade}
          name="cidade"
          autoComplete="off"
          maxLength={150}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={sugestoes.length > 0}
          aria-controls={`${id}-lista`}
          aria-activedescendant={sugestoes.length > 0 ? `${id}-${marcada}` : undefined}
          value={nome}
          onFocus={() => setUsado(true)}
          onBlur={arruma}
          onChange={(e) => {
            setNome(e.target.value)
            setMarcada(0)
            setAberta(true)
          }}
          onKeyDown={(e) => {
            if (sugestoes.length === 0) return
            if (e.key === 'Escape') setAberta(false)
            else if (e.key === 'Enter') escolhe(sugestoes[marcada])
            else if (e.key === 'ArrowDown') setMarcada((marcada + 1) % sugestoes.length)
            else if (e.key === 'ArrowUp') setMarcada((marcada + sugestoes.length - 1) % sugestoes.length)
            else return
            e.preventDefault()
          }}
        />
        <ul id={`${id}-lista`} role="listbox" aria-label={t.perfil.sugestoes} hidden={sugestoes.length === 0} className="absolute inset-x-0 top-full z-20 mt-1 rounded-2xl border-2 border-aba bg-fundo p-1 text-tinta shadow-xl">
          {sugestoes.map((c, i) => (
            <li
              key={c.nome + c.uf}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === marcada}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl px-3 font-semibold hover:bg-aba aria-selected:bg-aba"
              // Antes do toque terminar, para o campo não perder o foco
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => escolhe(c)}
            >
              <span className="min-w-0 truncate">{c.nome}</span> <span className="text-suave">{c.uf}</span>
            </li>
          ))}
        </ul>
      </div>
      <Opcoes rotulo={t.perfil.estado} name="estado" value={uf} onChange={(e) => setUf(e.target.value)}>
        {estados.map((sigla) => <option key={sigla}>{sigla}</option>)}
      </Opcoes>
    </div>
  )
}
