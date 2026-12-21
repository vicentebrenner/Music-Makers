import { Rodape, Topo } from '../componentes/Moldura'
import { usePreferencias } from '../preferencias/contexto'

export function Privacidade() {
  const { t } = usePreferencias()
  return (
    <>
      <title>{`${t.privacidade.titulo} | Music Makers`}</title>
      <Topo />
      <main className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(48px,8vw,120px)]">
        <h1 className="surge text-chamada">{t.privacidade.titulo}</h1>
        <p className="mt-7 max-w-[52ch] text-apoio text-suave">{t.privacidade.texto}</p>
        <div className="mt-14 grid max-w-3xl gap-10">
          {t.privacidade.secoes.map(([titulo, texto]) => (
            <section key={titulo} className="rola border-t-2 border-aba pt-6">
              <h2 className="text-[clamp(1.75rem,2.8vw,2.5rem)]">{titulo}</h2>
              <p className="mt-3 text-wrap">{texto}</p>
            </section>
          ))}
          <a className="font-bold underline" href="https://github.com/vicentebrenner/Music-Makers/issues" target="_blank" rel="noreferrer">
            {t.privacidade.contato}
          </a>
        </div>
      </main>
      <Rodape />
    </>
  )
}
