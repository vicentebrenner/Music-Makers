import { ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
import { memoria } from '../api/useBusca'
import { Janela } from '../componentes/Janela'
import { useSessao } from '../conta/contexto'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { usePreferencias } from '../preferencias/contexto'
import type { ValorBanda } from './contexto'

export function SeletorBanda({ banda, bandas, escolhe }: ValorBanda) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const [criando, setCriando] = useState(false)
  const podeCriar = usuario?.tipoUsuario === 'GESTOR'
  if (!banda) return null
  const nome = <b className="min-w-0 flex-1 truncate text-lg font-[850] tracking-tight">{banda.banda.nome}</b>
  if (bandas.length === 1 && !podeCriar) return <div className="flex min-h-12 min-w-0 items-center px-4">{nome}</div>

  return (
    <>
      <label className="relative flex min-h-12 min-w-0 items-center gap-2 rounded-full bg-aba px-4 focus-within:outline-3 focus-within:outline-[#3f8cff]">
        {nome}
        <ChevronsUpDown size={18} className="shrink-0 text-suave" />
        <select
          aria-label={t.banda.escolher}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
          value={banda.banda.id}
          onChange={(e) => (e.target.value === 'nova' ? setCriando(true) : escolhe(Number(e.target.value)))}
        >
          {bandas.map(({ banda: { id, nome: texto } }) => (
            <option key={id} value={id}>{texto}</option>
          ))}
          {podeCriar && <option value="nova">+ {t.banda.criar}</option>}
        </select>
      </label>
      {criando && (
        <Janela titulo={t.banda.criar} aoFechar={() => setCriando(false)}>
          <FormularioBanda
            botao={t.perfil.comecoGestor.botao}
            aoSalvar={async (id) => {
              await memoria.invalidateQueries()
              escolhe(id)
              setCriando(false)
            }}
          />
        </Janela>
      )}
    </>
  )
}
