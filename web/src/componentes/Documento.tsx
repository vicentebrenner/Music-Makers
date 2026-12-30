import { Check, ChevronDown, Copy, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import type { Secao } from '../preferencias/pt'
import { Rodape, Topo } from './Moldura'

const CONTATO = 'contato@vicentebrenner.com'

type Props = {
  titulo: string
  texto: string
  data: string
  resumo: string[]
  secoes: Secao[]
  contato: string
  assunto?: string
  icones: LucideIcon[]
  iconesDoResumo: LucideIcon[]
  // O que vem depois do texto da seção, pelo número dela
  extras?: Record<number, ReactNode>
}

// Privacidade e termos de uso: índice que acompanha a leitura e seções que abrem
export function Documento({ titulo, texto, data, resumo, secoes, contato, assunto, icones, iconesDoResumo, extras = {} }: Props) {
  const { t, idioma } = usePreferencias()
  const [copiado, setCopiado] = useState(false)
  const [abertas, setAbertas] = useState(() => new Set([0]))
  const [atual, setAtual] = useState(0)
  const lista = useRef<HTMLDivElement>(null)
  const email = `mailto:${CONTATO}${assunto ? `?subject=${encodeURIComponent(assunto)}` : ''}`

  useEffect(() => {
    // A seção atual é a última que já passou do alto da tela
    const marca = () => setAtual(Math.max(0, [...lista.current!.children].filter((s) => s.getBoundingClientRect().top < innerHeight / 3).length - 1))
    addEventListener('scroll', marca, { passive: true })
    return () => removeEventListener('scroll', marca)
  }, [])

  const muda = (n: number, aberta: boolean) => setAbertas((antes) => {
    if (antes.has(n) === aberta) return antes
    const novas = new Set(antes)
    if (aberta) novas.add(n)
    else novas.delete(n)
    return novas
  })
  const todas = abertas.size === secoes.length

  return (
    <>
      <title>{`${titulo} | Music Makers`}</title>
      <Topo />
      <main className="mx-auto max-w-[1180px] px-[max(5vw,16px)] py-[clamp(36px,5vw,72px)]">
        <h1 className="surge text-titulo">{titulo}</h1>
        <p className="mt-4 max-w-[60ch] text-apoio text-wrap text-suave">{texto}</p>
        <p className="mt-3 text-[15px] text-suave">{t.documento.atualizado} <time dateTime={data}>{new Intl.DateTimeFormat(idioma, { dateStyle: idioma === 'en' ? 'long' : 'short', timeZone: 'UTC' }).format(new Date(data))}</time></p>
        <ul className="mt-8 grid gap-3 md:grid-cols-3">
          {resumo.map((frase, i) => {
            const Icone = iconesDoResumo[i]
            const conteudo = <><Icone size={24} className="shrink-0 text-marca" /> {frase}</>
            const estilo = 'flex min-h-16 items-center gap-3.5 rounded-xl border border-linha bg-aba px-5 py-3 text-lg leading-snug font-bold'
            // O último dos termos é o convite para escrever
            return <li key={frase}>{assunto && i === resumo.length - 1 ? <a className={`${estilo} transition-colors hover:border-marca`} href={email}>{conteudo}</a> : <span className={estilo}>{conteudo}</span>}</li>
          })}
        </ul>
        <div className="mt-8 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[250px_minmax(0,1fr)]">
          <nav className="top-6 rounded-xl bg-aba p-3 lg:sticky" aria-label={t.documento.indice}>
            <p className="px-3 pt-1 pb-2 text-[15px] font-bold" aria-hidden="true">{t.documento.indice}</p>
            <ol className="grid gap-0.5 sm:max-lg:grid-cols-2">
              {secoes.map(({ nome }, i) => (
                <li key={nome}>
                  <a
                    className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-1.5 text-[15px] leading-snug font-semibold text-suave transition-colors hover:text-tinta lg:aria-[current]:bg-(--t-selo) lg:aria-[current]:text-(--t-selo-tinta)"
                    href={`#s${i + 1}`}
                    aria-current={i === atual ? 'location' : undefined}
                    onClick={() => muda(i, true)}
                  >
                    <span className="w-5 shrink-0 tabular-nums">{i + 1}.</span> {nome}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div>
            <button className="mb-2 ml-auto flex min-h-11 items-center px-2 text-[15px] font-bold underline" onClick={() => setAbertas(new Set(todas ? [] : secoes.keys()))}>{todas ? t.documento.fechar : t.documento.abrir}</button>
            <div ref={lista} className="divide-y divide-linha rounded-xl bg-aba px-4 sm:px-6">
              {secoes.map(({ nome, resumo: linha, itens }, i) => {
                const Icone = icones[i]
                return (
                  // Fechado, o texto continua na página, e a busca do navegador ainda acha
                  <details key={nome} id={`s${i + 1}`} className="secao group scroll-mt-4" open={abertas.has(i)} onToggle={(e) => muda(i, e.currentTarget.open)}>
                    <summary className="flex cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden">
                      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-(--t-selo) text-(--t-selo-tinta)"><Icone size={21} /></span>
                      <span className="min-w-0 flex-1">
                        <h2 className="text-xl !leading-snug">{i + 1}. {nome}</h2>
                        <span className="block text-[15px] text-wrap text-suave">{linha}</span>
                      </span>
                      <ChevronDown size={20} className="shrink-0 text-suave transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="pb-6 sm:pl-15">
                      <ul className="grid max-w-[70ch] gap-2.5">
                        {itens.map((item) => {
                          const [rotulo, explica] = Array.isArray(item) ? item : ['', item]
                          return <li key={rotulo + explica} className="relative pl-5 before:absolute before:top-[0.65em] before:left-0 before:size-1.5 before:rounded-full before:bg-marca">{rotulo && <b>{rotulo}: </b>}{explica}</li>
                        })}
                      </ul>
                      {extras[i]}
                    </div>
                  </details>
                )
              })}
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-2">
              {contato} <a className="font-bold break-all underline" href={email}>{CONTATO}</a>
              <button
                className="grid size-11 place-items-center rounded-lg transition-colors hover:bg-aba"
                aria-label={copiado ? t.publico.textoCopiado : t.documento.copiar}
                title={t.documento.copiar}
                onClick={() => void navigator.clipboard.writeText(CONTATO).then(() => setCopiado(true)).catch(() => {})}
              >
                {copiado ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </p>
          </div>
        </div>
      </main>
      <Rodape />
    </>
  )
}
