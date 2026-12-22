import type { ReactNode } from 'react'

export function Titulo({ texto, descricao, children }: { texto: string; descricao?: string; children?: ReactNode }) {
  return (
    <header className="mb-8">
      <title>{`${texto} | Music Makers`}</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[clamp(2.5rem,6vw,4.5rem)]">{texto}</h1>
        {children}
      </div>
      {descricao && <p className="mt-3 text-wrap text-suave">{descricao}</p>}
    </header>
  )
}
