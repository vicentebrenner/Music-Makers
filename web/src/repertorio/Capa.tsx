import { Music } from 'lucide-react'

// A capa do disco vem do Deezer, que também é quem faz a busca
export function Capa({ capa, className = 'size-16' }: { capa: string | null; className?: string }) {
  if (capa) return <img src={`https://cdn-images.dzcdn.net/images/cover/${capa}/250x250-000000-80-0-0.jpg`} alt="" loading="lazy" width={250} height={250} className={`shrink-0 rounded-2xl bg-fundo object-cover ${className}`} />
  return <span className={`grid shrink-0 place-items-center rounded-2xl bg-fundo text-suave ${className}`} aria-hidden="true"><Music size={26} /></span>
}
