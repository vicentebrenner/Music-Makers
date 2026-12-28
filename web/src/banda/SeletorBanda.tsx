import { ChevronsUpDown, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { memoria } from '../api/useBusca'
import { Foto } from '../componentes/Foto'
import { Janela } from '../componentes/Janela'
import { Lista } from '../componentes/Lista'
import { useSessao } from '../conta/contexto'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { usePreferencias } from '../preferencias/contexto'
import type { ValorBanda } from './contexto'

const NOVA = 'nova'

export function SeletorBanda({ banda, bandas, escolhe }: ValorBanda) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberta, setAberta] = useState(false)
  const [criando, setCriando] = useState(false)
  const podeCriar = usuario?.tipoUsuario === 'GESTOR'
  if (!banda) return null
  const atual = (
    <>
      <Foto banda foto={banda.banda.foto} className="size-9" />
      <b className="min-w-0 flex-1 truncate text-left text-lg font-[850] tracking-tight">{banda.banda.nome}</b>
    </>
  )
  if (bandas.length === 1 && !podeCriar) return <div className="flex min-h-13 min-w-0 items-center gap-2.5 px-2">{atual}</div>

  return (
    <>
      <button ref={botao} type="button" aria-haspopup="listbox" aria-expanded={aberta} aria-label={`${t.banda.escolher}: ${banda.banda.nome}`} className="flex min-h-13 min-w-0 items-center gap-2.5 rounded-full bg-aba pr-4 pl-2" onClick={() => setAberta(true)}>
        {atual}
        <ChevronsUpDown size={18} className="shrink-0 text-suave" />
      </button>
      {aberta && (
        <Lista
          ancora={botao}
          rotulo={t.banda.escolher}
          atual={String(banda.banda.id)}
          itens={[
            ...bandas.map(({ banda: { id, nome, foto } }) => ({ valor: String(id), nome, icone: <Foto banda foto={foto} className="size-9" /> })),
            ...(podeCriar ? [{ valor: NOVA, nome: t.banda.criar, separa: true, icone: <span className="grid size-9 shrink-0 place-items-center"><Plus size={20} /></span> }] : []),
          ]}
          aoEscolher={(valor) => (valor === NOVA ? setCriando(true) : escolhe(Number(valor)))}
          aoFechar={() => setAberta(false)}
        />
      )}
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
