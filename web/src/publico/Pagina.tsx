import type { ReactNode } from 'react'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Rodape, Topo } from '../componentes/Moldura'
import { NaoEncontrada } from '../componentes/NaoEncontrada'
import { usePreferencias } from '../preferencias/contexto'

type Props = { busca: { dados?: unknown; falhou: boolean; sumiu: boolean; recarrega: () => void }; rascunho?: boolean; children: ReactNode }

export function Pagina({ busca, rascunho, children }: Props) {
  const { t } = usePreferencias()
  if (busca.sumiu) return <NaoEncontrada />
  return (
    <>
      <Topo />
      <main className="mx-auto min-h-[70svh] max-w-[1340px] px-3">
        {busca.falhou && <Falha tentar={busca.recarrega} />}
        {!busca.dados && !busca.falhou && <Carregando className="*:first:col-span-full *:first:!h-64 lg:grid-cols-2" quantos={3} />}
        {rascunho && <p className="mb-3 rounded-[28px] bg-(--t-selo) px-6 py-4 font-semibold text-(--t-selo-tinta)">{t.publico.rascunho}</p>}
        {children}
      </main>
      <Rodape />
    </>
  )
}

// A faixa grande do topo, igual para músico e banda
export function Capa({ nome, linhas, children }: { nome: string; linhas: string[]; children?: ReactNode }) {
  return (
    <header className="surge rounded-secao bg-destaque p-[clamp(28px,5vw,72px)] text-destaque-tinta">
      <h1 className="text-chamada break-words">{nome}</h1>
      {linhas.filter(Boolean).map((linha) => <p key={linha} className="mt-4 text-apoio font-semibold text-wrap">{linha}</p>)}
      <div className="mt-8 flex flex-wrap gap-2">{children}</div>
    </header>
  )
}

export function Bloco({ titulo, cor, children }: { titulo: string; cor: 1 | 2 | 3; children: ReactNode }) {
  return (
    <section className="rola min-w-0 rounded-[clamp(2rem,3vw,3rem)] p-[clamp(24px,3.5vw,48px)]" style={{ background: `var(--s${cor})`, color: `var(--i${cor})` }}>
      <h2 className="mb-5 text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
      {children}
    </section>
  )
}
