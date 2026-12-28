import type { LucideIcon } from 'lucide-react'
import { usePreferencias } from '../preferencias/contexto'
import { Rodape, Topo } from './Moldura'

type Props = { titulo: string; texto: string; data: string; resumo: string[]; secoes: string[][]; contato: string; icones: LucideIcon[] }

// Privacidade e termos de uso
export function Documento({ titulo, texto, data, resumo, secoes, contato, icones }: Props) {
  const { idioma } = usePreferencias()
  return (
    <>
      <title>{`${titulo} | Music Makers`}</title>
      <Topo />
      <main className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(48px,8vw,120px)]">
        <h1 className="surge text-chamada">{titulo}</h1>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 text-suave">
          <p className="max-w-[52ch] text-apoio">{texto}</p>
          <time dateTime={data} className="ml-auto text-[14px]">{new Intl.DateTimeFormat(idioma, { dateStyle: idioma === 'en' ? 'medium' : 'short', timeZone: 'UTC' }).format(new Date(data))}</time>
        </div>
        <ul className="rola mt-10 grid gap-5 rounded-secao bg-destaque p-[clamp(28px,3.5vw,48px)] text-destaque-tinta md:grid-cols-3">
          {resumo.map((frase, i) => {
            const Icone = icones[i]
            return <li key={frase} className="flex items-center gap-4 text-xl leading-snug font-bold"><Icone size={30} className="shrink-0" /> {frase}</li>
          })}
        </ul>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {secoes.map(([nome, conteudo]) => (
            <section key={nome} className="rounded-[32px] md:last:odd:col-span-2 bg-aba p-[clamp(24px,2.8vw,40px)]">
              <h2 className="text-[clamp(1.75rem,2.8vw,2.5rem)]">{nome}</h2>
              <p className="mt-3 text-wrap">{conteudo}</p>
            </section>
          ))}
        </div>
        <p className="mt-8">
          {contato}{' '}
          <a className="font-bold underline" href="mailto:contato@vicentebrenner.com">contato@vicentebrenner.com</a>
        </p>
      </main>
      <Rodape />
    </>
  )
}
