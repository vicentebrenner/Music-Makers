import type { ReactNode } from 'react'

export function Titulo({ texto, children }: { texto: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <title>{`${texto} | Music Makers`}</title>
      <h1 className="text-[clamp(2.5rem,6vw,4.5rem)]">{texto}</h1>
      {children}
    </div>
  )
}
