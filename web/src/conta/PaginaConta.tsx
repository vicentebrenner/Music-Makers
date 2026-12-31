import { ArrowLeft, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '../componentes/Logo'
import { usePreferencias } from '../preferencias/contexto'

type Props = {
  titulo: string
  texto?: ReactNode
  // Com ícone, a página é um recado: tudo no meio
  Icone?: LucideIcon
  passos?: { atual: number; total: number; volta: () => void }
  // Título e conteúdo direto no palco, sem o cartão
  aberta?: boolean
  // O que fica na linha do logo
  canto?: ReactNode
  children?: ReactNode
}

// Um palco escuro nos dois temas, com o formulário em um cartão no meio
export function PaginaConta({ titulo, texto, Icone, passos, aberta, canto, children }: Props) {
  const { t } = usePreferencias()
  return (
    <div className="relative isolate flex min-h-svh flex-col">
      <title>{`${titulo} | Music Makers`}</title>
      <div className="cena !absolute inset-0 -z-10" aria-hidden="true"><div className="luz" /><div className="chao" /></div>
      <header className="flex items-center justify-between gap-3 px-[max(5vw,16px)] py-3 text-white md:py-4">
        <Logo soSimbolo={canto ? 'max-[389px]:hidden' : ''} />
        {canto}
      </header>
      <main className={`cresce m-auto w-full px-3 pt-1 pb-4 ${aberta ? 'max-w-3xl' : 'max-w-[464px]'}`}>
        <div className={aberta ? 'px-2 text-center text-white' : `rounded-xl bg-fundo p-5 shadow-2xl ring-1 ring-linha sm:px-8 sm:py-6 ${Icone ? 'text-center' : ''}`}>
          {passos && (
            <div className={`mb-3 flex min-h-11 items-center gap-3 ${aberta ? 'mx-auto max-w-xs' : ''}`}>
              {passos.atual > 0 && <button type="button" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-aba" aria-label={t.conta.voltar} title={t.conta.voltar} onClick={passos.volta}><ArrowLeft size={20} /></button>}
              <p className="sr-only" role="status">{t.conta.passo} {passos.atual + 1} {t.agenda.de} {passos.total}</p>
              {Array.from({ length: passos.total }, (_, n) => <i key={n} aria-hidden="true" className={`h-1.5 flex-1 rounded-full transition-colors ${n <= passos.atual ? (aberta ? 'bg-white' : 'bg-marca') : aberta ? 'bg-white/25' : 'bg-tinta/15'}`} />)}
            </div>
          )}
          {Icone && <span className="mx-auto mb-5 grid size-16 place-items-center rounded-xl bg-destaque text-destaque-tinta"><Icone size={30} /></span>}
          <h1 className={aberta ? 'text-[clamp(2rem,5vw,3.75rem)]' : 'text-[clamp(1.625rem,3vw,2.125rem)]'}>{titulo}</h1>
          {texto && <div className={`mt-2.5 text-wrap ${aberta ? 'text-white/80' : 'text-suave'}`}>{texto}</div>}
          <div className={`grid gap-4 ${aberta ? 'mt-8' : 'mt-5'}`}>{children}</div>
        </div>
      </main>
    </div>
  )
}

export function OutraPagina({ pergunta, para, nome }: { pergunta: string; para: string; nome: string }) {
  return (
    <p className="flex items-center gap-3 text-[15px] text-white/80">
      <span className="max-sm:hidden">{pergunta}</span>
      <Link className="inline-flex min-h-11 items-center rounded-lg border border-white/40 px-5 font-bold whitespace-nowrap text-white transition-colors hover:border-white" to={para}>{nome}</Link>
    </p>
  )
}

export function VoltarParaEntrar() {
  const { t } = usePreferencias()
  return <Link className="inline-flex min-h-11 items-center gap-2 font-semibold whitespace-nowrap" to="/entrar"><ArrowLeft size={18} /> <span className="sm:hidden">{t.conta.voltar}</span><span className="max-sm:hidden">{t.conta.voltarEntrar}</span></Link>
}
