import { ListMusic, Users } from 'lucide-react'
import { Chamada, Rodape, Topo } from '../componentes/Moldura'
import { usePreferencias } from '../preferencias/contexto'

const equipe = [
  { nome: 'Vicente Brenner', foto: '/vicente.webp', papel: 'vicente', instagram: 'vicentebrenner' },
  { nome: 'Jean Carlo', foto: '/jean.webp', papel: 'jean', instagram: 'jean.csouza' },
] as const

const icones = [ListMusic, Users]

export function Sobre() {
  const { t, tema } = usePreferencias()
  return (
    <>
      <title>{`${t.sobre} | Music Makers`}</title>
      <Topo />
      <main>
        <header className="mx-auto grid max-w-[1340px] items-center gap-8 px-[max(5vw,16px)] py-[clamp(40px,6vw,96px)] lg:grid-cols-[3fr_2fr]">
          <div>
            <h1 className="surge max-w-[13ch] text-titulo">{t.paginaSobre.titulo}</h1>
            <p className="mt-6 max-w-[62ch] text-apoio text-wrap text-suave">{t.paginaSobre.texto}</p>
          </div>
          {/* Os instrumentos dos dois */}
          <div className="grid max-lg:hidden" aria-hidden="true">
            <img className="w-[88%]" src={`/instrumentos/gaita-${tema}.webp`} alt="" width={852} height={571} />
            <img className="-mt-[16%] w-[88%] justify-self-end" src={`/instrumentos/violao-${tema}.webp`} alt="" width={852} height={571} />
          </div>
        </header>
        <div className="m-3 grid gap-3 md:grid-cols-2">
          {t.paginaSobre.blocos.map(([titulo, texto], i) => {
            const Icone = icones[i]
            return (
              <section
                key={titulo}
                className="rola rounded-secao p-[clamp(28px,3.5vw,48px)] transition-colors duration-500"
                style={{ background: `var(--s${i + 1})`, color: `var(--i${i + 1})` }}
              >
                <span className="mb-6 grid size-14 place-items-center rounded-xl bg-destaque text-destaque-tinta"><Icone size={26} /></span>
                <h2 className="text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
                <p className="mt-3 text-wrap">{texto}</p>
              </section>
            )
          })}
        </div>
        <section className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(48px,7vw,104px)]">
          <h2 className="rola text-titulo">{t.paginaSobre.equipe}</h2>
          <p className="mt-2 mb-8 text-apoio text-suave">{t.paginaSobre.equipeTexto}</p>
          <ul className="grid gap-x-5 gap-y-10 sm:grid-cols-2">
            {equipe.map(({ nome, foto, papel, instagram }) => (
              <li key={nome} className="rola">
                <img className="aspect-[7/8] w-full rounded-xl object-cover" src={foto} alt={nome} width={560} height={640} loading="lazy" />
                <b className="mt-4 block text-2xl tracking-tight">{nome}</b>
                <p className="mt-1 max-w-[60ch] text-wrap">{t.paginaSobre.papeis[papel]}</p>
                <a className="inline-flex min-h-11 items-center text-suave underline" href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noreferrer">
                  @{instagram}
                </a>
              </li>
            ))}
          </ul>
        </section>
        <Chamada />
      </main>
      <Rodape />
    </>
  )
}
