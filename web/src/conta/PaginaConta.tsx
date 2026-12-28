import { ArrowLeft, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '../componentes/Logo'
import { usePreferencias } from '../preferencias/contexto'
import { Vitrine } from './Vitrine'

// Com ícone, a página é um recado: tudo no meio. O canto é o que fica na linha do logo
type Props = { titulo: string; texto?: ReactNode; Icone?: LucideIcon; passo?: 1 | 2; canto?: ReactNode; children?: ReactNode }

export function PaginaConta({ titulo, texto, Icone, passo, canto, children }: Props) {
  const { t } = usePreferencias()
  return (
    <div className="grid min-h-svh items-start lg:grid-cols-2">
      <title>{`${titulo} | Music Makers`}</title>
      <div className="flex min-h-svh min-w-0 flex-col px-[max(5vw,20px)] py-4">
        <header className="flex items-center justify-between gap-3">
          <Logo soSimbolo={canto ? 'max-[389px]:hidden' : ''} />
          {canto}
        </header>
        {/* 400 px é o máximo do botão do Google: assim tudo fica com a mesma largura */}
        <main className={`surge mx-auto my-auto w-full max-w-[400px] py-8 ${Icone ? 'text-center' : ''}`}>
          {Icone && <span className="mx-auto mb-8 grid size-24 place-items-center rounded-full bg-destaque text-destaque-tinta ring-[14px] ring-destaque/15"><Icone size={42} /></span>}
          {passo && (
            <div className="mb-5">
              <div className="mb-2 flex gap-2" aria-hidden="true">
                {[1, 2].map((n) => <i key={n} className={`h-1.5 flex-1 rounded-full ${n <= passo ? 'bg-destaque' : 'bg-aba'}`} />)}
              </div>
              <p className="text-[15px] font-semibold text-suave">{t.conta.passos[passo - 1]}</p>
            </div>
          )}
          <h1 className={Icone ? 'text-[clamp(1.75rem,3vw,2.25rem)]' : 'text-[clamp(2.25rem,4vw,3.25rem)]'}>{titulo}</h1>
          {texto && <div className="mt-3 text-wrap text-suave">{texto}</div>}
          <div className="mt-7 grid gap-5">{children}</div>
        </main>
      </div>
      <Vitrine />
    </div>
  )
}

export function OutraPagina({ pergunta, para, nome }: { pergunta: string; para: string; nome: string }) {
  return (
    <p className="flex items-center gap-3 text-[15px] text-suave">
      <span className="max-sm:hidden">{pergunta}</span>
      <Link className="inline-flex min-h-11 items-center rounded-full border-2 border-tinta/25 px-5 font-bold whitespace-nowrap text-tinta transition-colors hover:border-tinta" to={para}>{nome}</Link>
    </p>
  )
}

export function VoltarParaEntrar() {
  const { t } = usePreferencias()
  return <Link className="inline-flex min-h-11 items-center gap-2 font-semibold whitespace-nowrap" to="/entrar"><ArrowLeft size={18} /> <span className="sm:hidden">{t.conta.voltar}</span><span className="max-sm:hidden">{t.conta.voltarEntrar}</span></Link>
}
