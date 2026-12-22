import type { ReactNode } from 'react'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Rodape, Topo } from '../componentes/Moldura'
import { Inicial } from '../componentes/Inicial'
import { NaoEncontrada } from '../componentes/NaoEncontrada'
import { usePreferencias } from '../preferencias/contexto'

type Props = { busca: { dados?: unknown; falhou: boolean; sumiu: boolean; recarrega: () => void }; semPagina: string; rascunho?: boolean; children: ReactNode }

export function Pagina({ busca, semPagina, rascunho, children }: Props) {
  const { t } = usePreferencias()
  if (busca.sumiu) return <NaoEncontrada texto={semPagina} />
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
export function Capa({ nome, foto, linhas, children }: { nome: string; foto?: string | null; linhas: string[]; children?: ReactNode }) {
  return (
    <header className="surge flex items-center justify-between gap-8 rounded-secao bg-destaque p-[clamp(28px,4.5vw,64px)] text-destaque-tinta">
      <div className="min-w-0">
        <Inicial nome={nome} foto={foto} className="mb-6 size-20 !bg-white text-4xl !text-destaque md:hidden" />
        <h1 className="text-titulo break-words">{nome}</h1>
        {linhas.filter(Boolean).map((linha) => <p key={linha} className="mt-4 text-apoio font-semibold text-wrap">{linha}</p>)}
        <div className="mt-8 flex flex-wrap items-center gap-2">{children}</div>
      </div>
      <Inicial nome={nome} foto={foto} className="size-[clamp(160px,20vw,260px)] !bg-white text-[clamp(5rem,10vw,8rem)] !text-destaque max-md:hidden" />
    </header>
  )
}

// Lado a lado na tela grande. Bloco sozinho na linha ocupa a largura toda
export const Blocos = ({ children }: { children: ReactNode }) => <div className="mt-3 flex flex-wrap gap-3 *:grow *:basis-full lg:*:basis-[45%]">{children}</div>

export const estiloChamar = 'inline-flex min-h-13 items-center gap-2 rounded-full bg-white px-7 text-lg font-bold text-destaque transition-opacity hover:opacity-85'

export function Bloco({ titulo, cor, children }: { titulo: string; cor: 1 | 2 | 3; children: ReactNode }) {
  return (
    <section className="rola min-w-0 rounded-[clamp(2rem,3vw,3rem)] p-[clamp(24px,2.8vw,40px)]" style={{ background: `var(--s${cor})`, color: `var(--i${cor})` }}>
      <h2 className="mb-5 text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
      {children}
    </section>
  )
}
