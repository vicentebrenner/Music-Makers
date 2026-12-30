import { ChevronsUpDown, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { Foto } from '../componentes/Foto'
import { Lista } from '../componentes/Lista'
import { usePreferencias } from '../preferencias/contexto'
import type { ValorBanda } from './contexto'
import { NovaBanda } from './NovaBanda'

const NOVA = 'nova'

export function SeletorBanda({ banda, bandas, escolhe }: ValorBanda) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberta, setAberta] = useState(false)
  const [criando, setCriando] = useState(false)
  if (!banda) return null
  const atual = (
    <>
      <Foto foto={banda.banda.foto} className="size-9" />
      <b className="line-clamp-2 min-w-0 flex-1 text-left text-lg leading-tight break-words font-extrabold tracking-tight">{banda.banda.nome}</b>
    </>
  )

  return (
    <>
      <button ref={botao} type="button" aria-haspopup="listbox" aria-expanded={aberta} aria-label={`${t.banda.escolher}: ${banda.banda.nome}`} className="flex min-h-13 min-w-0 items-center gap-2.5 rounded-lg border border-linha bg-fundo pr-4 pl-2" onClick={() => setAberta(true)}>
        {atual}
        <ChevronsUpDown size={18} className="shrink-0 text-suave" />
      </button>
      {aberta && (
        <Lista
          ancora={botao}
          rotulo={t.banda.escolher}
          atual={String(banda.banda.id)}
          itens={[
            ...bandas.map(({ banda: { id, nome, foto } }) => ({ valor: String(id), nome, icone: <Foto foto={foto} className="size-9" /> })),
            { valor: NOVA, nome: t.banda.criar, separa: true, icone: <span className="grid size-9 shrink-0 place-items-center"><Plus size={20} /></span> },
          ]}
          aoEscolher={(valor) => (valor === NOVA ? setCriando(true) : escolhe(Number(valor)))}
          aoFechar={() => setAberta(false)}
        />
      )}
      {criando && <NovaBanda titulo={t.banda.criar} escolhe={escolhe} aoFechar={() => setCriando(false)} />}
    </>
  )
}
