import { ListMusic, Users } from 'lucide-react'
import { Chamada, Rodape, Topo } from '../componentes/Moldura'
import { usePreferencias } from '../preferencias/contexto'

const equipe = [
  { nome: 'Vicente Brenner', foto: '/vicente.webp', papel: 'vicente', instagram: 'vicentebrenner' },
  { nome: 'Jean Carlo', foto: '/jean.webp', papel: 'jean', instagram: 'jean.csouza' },
] as const

const icones = [ListMusic, Users]

export function Sobre() {
  const { t } = usePreferencias()
  return (
    <>
      <title>{`${t.sobre} | Music Makers`}</title>
      <Topo />
      <main>
        <header className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(48px,8vw,120px)]">
          <h1 className="surge max-w-[13ch] text-chamada">{t.paginaSobre.titulo}</h1>
          <p className="mt-7 max-w-[62ch] text-apoio text-wrap text-suave">{t.paginaSobre.texto}</p>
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
                <span className="mb-6 grid size-14 place-items-center rounded-full bg-destaque text-destaque-tinta"><Icone size={26} /></span>
                <h2 className="text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
                <p className="mt-3 text-wrap">{texto}</p>
              </section>
            )
          })}
        </div>
        <section className="mx-auto grid max-w-[1340px] items-center gap-10 px-[max(5vw,16px)] py-[clamp(60px,9vw,130px)] lg:grid-cols-[2fr_3fr]">
          <h2 className="rola max-w-[12ch] text-titulo">{t.paginaSobre.equipe}</h2>
          <ul className="grid gap-x-3 gap-y-8 sm:grid-cols-2">
            {equipe.map(({ nome, foto, papel, instagram }) => (
              <li key={nome} className="rola">
                <div className="group">
                  <img
                    className="aspect-[7/8] w-full rounded-[36px] object-cover transition-[border-radius] duration-500 group-hover:rounded-[36px_120px]"
                    src={foto}
                    alt={nome}
                    width={560}
                    height={640}
                    loading="lazy"
                  />
                </div>
                <b className="mt-4 block text-2xl tracking-tight">{nome}</b>
                <p className="mt-1 text-wrap">{t.paginaSobre.papeis[papel]}</p>
                <a className="inline-block py-1 text-suave underline" href={`https://www.instagram.com/${instagram}/`} target="_blank" rel="noreferrer">
                  @{instagram}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Chamada />
      <Rodape />
    </>
  )
}
