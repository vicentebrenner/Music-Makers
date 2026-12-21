import { Chamada, Rodape, Topo } from '../componentes/Moldura'
import { usePreferencias } from '../preferencias/contexto'

const equipe = [
  { nome: 'Vicente Brenner', foto: '/vicente.webp', instagram: 'vicentebrenner' },
  { nome: 'Jean Carlo', foto: '/jean.webp', instagram: 'jean.csouza' },
]

export function Sobre() {
  const { t } = usePreferencias()
  return (
    <>
      <title>{`${t.sobre} | Music Makers`}</title>
      <Topo />
      <main>
        <header className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(48px,8vw,120px)]">
          <h1 className="surge max-w-[13ch] text-chamada">{t.paginaSobre.titulo}</h1>
          <p className="mt-7 max-w-[52ch] text-apoio text-suave">{t.paginaSobre.texto}</p>
        </header>
        <div className="m-3 grid gap-3 md:grid-cols-3">
          {t.paginaSobre.blocos.map(([titulo, texto], i) => (
            <section
              key={titulo}
              className="rola flex min-h-72 flex-col justify-end rounded-secao p-[clamp(28px,3.5vw,48px)] transition-colors duration-500"
              style={{ background: `var(--s${i + 1})`, color: `var(--i${i + 1})` }}
            >
              <h2 className="text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
              <p className="mt-3 text-wrap">{texto}</p>
            </section>
          ))}
        </div>
        <section className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(60px,9vw,130px)]">
          <h2 className="rola max-w-[12ch] text-titulo">{t.paginaSobre.equipe}</h2>
          <ul className="mt-10 grid gap-x-3 gap-y-8 sm:max-w-3xl sm:grid-cols-2">
            {equipe.map(({ nome, foto, instagram }) => (
              <li key={nome} className="rola">
                <img
                  className="aspect-[7/8] w-full rounded-[36px] object-cover transition-[border-radius] duration-500 hover:rounded-[36px_120px]"
                  src={foto}
                  alt={nome}
                  width={560}
                  height={640}
                  loading="lazy"
                />
                <b className="mt-4 block text-2xl tracking-tight">{nome}</b>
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
