import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { estados } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { semAcento } from '../repertorio/tempo'
import { CampoSugestao } from './CampoSugestao'
import { Opcoes } from './Formulario'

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
  const achadas = termo.length > 1 ? (cidades ?? []).filter((c) => semAcento(c.nome).startsWith(termo)) : []
  // As do estado já escolhido vêm antes, e "Porto Alegre" antes de "Porto Alegre do Norte"
  const sugestoes = achadas.sort((a, b) => Number(b.uf === uf) - Number(a.uf === uf) || a.nome.length - b.nome.length).slice(0, MOSTRA)

  const escolhe = (c: Cidade) => {
    setNome(c.nome)
    setUf(c.uf)
  }
  // Quem digita "porto alegre" e não toca na lista também fica com o nome certo
  const arruma = () => {
    const iguais = (cidades ?? []).filter((c) => semAcento(c.nome) === termo)
    const certa = iguais.find((c) => c.uf === uf) ?? (iguais.length === 1 && !uf ? iguais[0] : undefined)
    if (certa) escolhe(certa)
  }

  return (
    <div className="grid grid-cols-[1fr_110px] gap-3">
      <CampoSugestao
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
      <Opcoes rotulo={t.perfil.estado} name="estado" value={uf} onChange={(e) => setUf(e.target.value)}>
        {estados.map((sigla) => <option key={sigla}>{sigla}</option>)}
      </Opcoes>
    </div>
  )
}
