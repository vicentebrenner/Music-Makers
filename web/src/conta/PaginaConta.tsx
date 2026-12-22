import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Voltar } from '../componentes/Voltar'
import { usePreferencias } from '../preferencias/contexto'

type Props = { titulo: string; texto?: ReactNode; Icone?: LucideIcon; passo?: 1 | 2; voltar?: boolean; children?: ReactNode }

export function PaginaConta({ titulo, texto, Icone, passo, voltar, children }: Props) {
  const { tema, t } = usePreferencias()
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <title>{`${titulo} | Music Makers`}</title>
      <div className="flex flex-col px-[max(5vw,20px)] py-4">
        <Link className="self-start py-2 text-xl font-[850] tracking-tight" to="/">Music Makers</Link>
        {/* 400 px é o máximo do botão do Google: assim tudo fica com a mesma largura */}
        <main className="surge mx-auto my-auto w-full max-w-[400px] py-10">
          {voltar && <Voltar para="/entrar" nome={t.entrar} />}
          {Icone && <span className="mb-6 grid size-16 place-items-center rounded-full bg-destaque text-destaque-tinta"><Icone size={28} /></span>}
          {passo && (
            <div className="mb-5">
              <div className="mb-2 flex gap-2" aria-hidden="true">
                {[1, 2].map((n) => <i key={n} className={`h-1.5 flex-1 rounded-full ${n <= passo ? 'bg-destaque' : 'bg-aba'}`} />)}
              </div>
              <p className="text-[15px] font-semibold text-suave">{t.conta.passos[passo - 1]}</p>
            </div>
          )}
          <h1 className="text-[clamp(2.5rem,5vw,3.75rem)]">{titulo}</h1>
          {texto && <p className="mt-3 text-wrap text-suave">{texto}</p>}
          <div className="mt-8 grid gap-5">{children}</div>
        </main>
      </div>
      <div className="m-3 grid place-items-center overflow-clip rounded-secao bg-destaque transition-colors duration-500 max-lg:hidden" aria-hidden="true">
        <img className="balanca w-[78%]" src={`/gaita-${tema}.webp`} alt="" width={852} height={571} />
      </div>
    </div>
  )
}

export function OutraPagina({ pergunta, para, nome }: { pergunta: string; para: string; nome: string }) {
  return <p className="text-center text-suave">{pergunta} <Link className="inline-block py-1 font-bold text-tinta underline" to={para}>{nome}</Link></p>
}
