import { ExternalLink, Play } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const site = (link: string) => new URL(link).hostname.replace(/^www\./, '')

function idDoYouTube(link: string) {
  if (!/^((www|m|music)\.)?(youtube\.com|youtu\.be)$/.test(new URL(link).hostname)) return null
  return link.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/)?.[1] ?? null
}

export function Videos({ links }: { links: string[] }) {
  const validos = links.filter((l) => /^https?:/.test(l) && URL.canParse(l))
  const videos = validos.filter(idDoYouTube)
  const outros = validos.filter((l) => !idDoYouTube(l))
  return (
    <div className="grid gap-3">
      {videos.length > 0 && (
        <div className={`grid gap-3 ${videos.length > 1 ? 'sm:grid-cols-2' : 'max-w-[720px]'}`}>
          {videos.map((l, i) => <Video key={l} id={idDoYouTube(l)!} numero={i + 1} />)}
        </div>
      )}
      {outros.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {outros.map((l) => (
            <li key={l}>
              <a className="inline-flex min-h-12 items-center gap-2 rounded-full bg-fundo px-5 font-bold text-tinta" href={l} target="_blank" rel="noreferrer"><ExternalLink size={18} /> {site(l)}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// O player pesa bastante: até o clique, só a capa
function Video({ id, numero }: { id: string; numero: number }) {
  const { t } = usePreferencias()
  const [tocando, setTocando] = useState(false)
  const titulo = `${t.publico.video} ${numero}`
  const estilo = 'relative aspect-video w-full overflow-hidden rounded-[28px] bg-black'
  if (tocando) {
    return <iframe className={estilo} title={titulo} src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`} allow="autoplay; encrypted-media; fullscreen" />
  }
  return (
    <button className={`group ${estilo}`} aria-label={`${t.publico.assistir} ${titulo}`} onClick={() => setTocando(true)}>
      <img className="size-full object-cover transition-transform duration-500 group-hover:scale-105" src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
      <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-destaque text-destaque-tinta transition-transform duration-300 group-hover:scale-110"><Play size={26} fill="currentColor" /></span>
    </button>
  )
}
