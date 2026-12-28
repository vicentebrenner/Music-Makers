import type { ReactNode } from 'react'
import { Voltar } from './Voltar'

type Props = { texto: string; descricao?: string; voltar?: { para: string; nome: string }; children?: ReactNode }

export function Titulo({ texto, descricao, voltar, children }: Props) {
  return (
    <header className="mb-8">
      <title>{`${texto} | Music Makers`}</title>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {voltar && <Voltar {...voltar} />}
        <h1 className="mr-auto min-w-0 text-[clamp(2.25rem,5vw,3.75rem)] break-words">{texto}</h1>
        {children}
      </div>
      {descricao && <p className="mt-3 text-wrap text-suave">{descricao}</p>}
    </header>
  )
}
