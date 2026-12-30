import type { ReactNode } from 'react'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Rodape, Topo } from '../componentes/Moldura'
import { NaoEncontrada } from '../componentes/NaoEncontrada'
import { Palco } from '../componentes/Palco'
import { usePreferencias } from '../preferencias/contexto'

type Props = { busca: { dados?: unknown; falhou: boolean; sumiu: boolean; recarrega: () => void }; semPagina: string; rascunho?: boolean; children: ReactNode }

export function Pagina({ busca, semPagina, rascunho, children }: Props) {
  const { t } = usePreferencias()
  if (busca.sumiu) return <NaoEncontrada texto={semPagina} />
  return (
    <>
      <Topo />
      <main className="mx-auto max-w-[1340px] px-3">
        {busca.falhou && <Falha tentar={busca.recarrega} />}
        {!busca.dados && !busca.falhou && <Carregando className="*:first:col-span-full *:first:!h-64 lg:grid-cols-2" quantos={3} />}
        {rascunho && <p className="mb-3 rounded-xl bg-(--t-selo) px-6 py-4 font-semibold text-(--t-selo-tinta)">{t.publico.rascunho}</p>}
        {children}
      </main>
      <Rodape />
    </>
  )
}

type CapaProps = { nome: string; foto?: string | null; estilo?: string | null; linha?: string; canto?: ReactNode; children?: ReactNode }

// A faixa grande do topo, igual para músico e banda
export function Capa({ nome, foto, estilo, linha, canto, children }: CapaProps) {
  return (
    <Palco foto={foto} estilo={estilo} className="surge flex min-h-[clamp(30rem,44vw,36rem)] flex-col justify-end p-[clamp(20px,4vw,56px)]">
      <div className="absolute top-5 right-5 md:top-6 md:right-6">{canto}</div>
      <h1 className="max-w-[14ch] text-titulo break-words">{nome}</h1>
      {linha && <p className="mt-4 max-w-[40ch] text-apoio font-semibold text-wrap">{linha}</p>}
      <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 empty:hidden">{children}</div>
    </Palco>
  )
}

export const estiloNaCapa = 'inline-flex min-h-11 items-center gap-2 rounded-lg bg-black/45 px-4 text-[15px] font-bold transition-colors hover:bg-black/70'

// Lado a lado na tela grande. Bloco sozinho na linha ocupa a largura toda
export const Blocos = ({ children }: { children: ReactNode }) => <div className="mt-3 flex flex-wrap gap-3 *:grow *:basis-full lg:*:basis-[45%]">{children}</div>

export const estiloChamar = 'inline-flex min-h-13 items-center gap-2 rounded-lg bg-white px-7 text-lg font-bold text-[#14161a] transition-opacity hover:opacity-85'

export function Bloco({ titulo, cor, children }: { titulo: string; cor: 1 | 2 | 3; children: ReactNode }) {
  return (
    <section className="rola min-w-0 rounded-xl p-[clamp(24px,2.8vw,40px)]" style={{ background: `var(--s${cor})`, color: `var(--i${cor})` }}>
      <h2 className="mb-5 text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
      {children}
    </section>
  )
}
