import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Atalhos } from '../componentes/Atalhos'
import { usePreferencias } from '../preferencias/contexto'

export function PaginaConta({ titulo, texto, children }: { titulo: string; texto?: ReactNode; children?: ReactNode }) {
  const { tema } = usePreferencias()
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <title>{`${titulo} | Music Makers`}</title>
      <div className="flex flex-col px-[max(5vw,20px)] py-4">
        <div className="flex items-center justify-between">
          <Link className="py-2 text-xl font-[850] tracking-tight" to="/">Music Makers</Link>
          <Atalhos />
        </div>
        <main className="surge mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-[clamp(2.5rem,5vw,3.75rem)]">{titulo}</h1>
          {texto && <p className="mt-3 text-suave">{texto}</p>}
          <div className="mt-8 grid gap-5">{children}</div>
        </main>
      </div>
      <div className="m-3 grid place-items-center overflow-clip rounded-secao bg-destaque transition-colors duration-500 max-lg:hidden" aria-hidden="true">
        <img className="balanca w-[78%]" src={`/gaita-${tema}.webp`} alt="" width={852} height={571} />
      </div>
    </div>
  )
}
