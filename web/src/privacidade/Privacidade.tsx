import { Download, EyeOff, HeartHandshake } from 'lucide-react'
import { Rodape, Topo } from '../componentes/Moldura'
import { usePreferencias } from '../preferencias/contexto'

const icones = [HeartHandshake, EyeOff, Download]

export function Privacidade() {
  const { t } = usePreferencias()
  return (
    <>
      <title>{`${t.privacidade.titulo} | Music Makers`}</title>
      <Topo />
      <main className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(48px,8vw,120px)]">
        <h1 className="surge text-chamada">{t.privacidade.titulo}</h1>
        <p className="mt-7 max-w-[52ch] text-apoio text-suave">{t.privacidade.texto}</p>
        <ul className="rola mt-10 grid gap-5 rounded-secao bg-destaque p-[clamp(28px,3.5vw,48px)] text-destaque-tinta md:grid-cols-3">
          {t.privacidade.resumo.map((frase, i) => {
            const Icone = icones[i]
            return <li key={frase} className="flex items-center gap-4 text-xl leading-snug font-bold"><Icone size={30} className="shrink-0" /> {frase}</li>
          })}
        </ul>
        {/* Em colunas, os cartões curtos e longos se encaixam sem buraco */}
        <div className="mt-3 gap-3 md:columns-2">
          {t.privacidade.secoes.map(([titulo, texto]) => (
            <section key={titulo} className="mb-3 break-inside-avoid rounded-[32px] bg-aba p-[clamp(24px,2.8vw,40px)]">
              <h2 className="text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
              <p className="mt-3 text-wrap">{texto}</p>
            </section>
          ))}
        </div>
        <p className="mt-8">
          {t.privacidade.contato}{' '}
          <a className="font-bold underline" href="mailto:contato@vicentebrenner.com">contato@vicentebrenner.com</a>
        </p>
      </main>
      <Rodape />
    </>
  )
}
