import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { estados } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { semAcento } from '../repertorio/tempo'
import { CampoSugestao } from './CampoSugestao'
import { Opcoes } from './Opcoes'

const MOSTRA = 6
type Cidade = { nome: string; uf: string }

// Todas as cidades do Brasil (IBGE), guardadas no próprio site. Só baixa quando alguém vai preencher
const busca = () =>
  fetch('/cidades.json')
    .then((r) => r.json() as Promise<Record<string, string[]>>)
    .then((porEstado) => Object.entries(porEstado).flatMap(([uf, nomes]) => nomes.map((nome): Cidade => ({ nome, uf }))))

export function CidadeEstado({ cidade, estado }: { cidade?: string | null; estado?: string | null }) {
  const { t } = usePreferencias()
  const [nome, setNome] = useState(cidade ?? '')
  const [uf, setUf] = useState(estado ?? '')
  const [usado, setUsado] = useState(false)
  const { data: cidades } = useQuery({ queryKey: ['cidades'], queryFn: busca, enabled: usado, staleTime: Infinity })

  const termo = semAcento(nome.trim())
  const doEstado = (cidades ?? []).filter((c) => !uf || c.uf === uf)
  const achadas = termo.length > 1 ? doEstado.filter((c) => semAcento(c.nome).startsWith(termo)) : []
  // "Porto Alegre" vem antes de "Porto Alegre do Norte"
  const sugestoes = achadas.sort((a, b) => a.nome.length - b.nome.length).slice(0, MOSTRA)

  const campo = useRef<HTMLInputElement>(null)
  const existe = !cidades || !termo || doEstado.some((c) => semAcento(c.nome) === termo)
  useEffect(() => campo.current?.setCustomValidity(existe ? '' : t.perfil.cidadeDaLista), [existe, t])

  const escolhe = (c: Cidade) => {
    setNome(c.nome)
    setUf(c.uf)
  }
  // Quem digita "porto alegre" e não toca na lista também fica com o nome certo
  const arruma = () => {
    const iguais = doEstado.filter((c) => semAcento(c.nome) === termo)
    if (iguais.length === 1) escolhe(iguais[0])
  }

  return (
    <div className="grid grid-cols-[110px_1fr] gap-3">
      <Opcoes
        curto
        rotulo={t.perfil.estado}
        name="estado"
        valor={uf}
        itens={estados}
        aoMudar={(novo) => {
          if (novo !== uf) setNome('')
          setUf(novo)
        }}
      />
      <CampoSugestao
        ref={campo}
        rotulo={t.perfil.cidade}
        name="cidade"
        maxLength={150}
        value={nome}
        opcoes={sugestoes}
        mostra={(c) => [c.nome, c.uf]}
        aoDigitar={setNome}
        aoEscolher={escolhe}
        onFocus={() => setUsado(true)}
        onBlur={arruma}
      />
    </div>
  )
}
