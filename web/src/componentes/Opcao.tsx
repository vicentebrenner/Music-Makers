import { ChevronRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

type Props = { Icone: LucideIcon; nome: string; texto?: string; perigo?: boolean } & ({ aoClicar: () => void } | { para: string })

// Cartão curto que leva a outra tela ou abre um pop-up
export function Opcao({ Icone, nome, texto, perigo, ...acao }: Props) {
  const className = `flex min-h-20 w-full min-w-0 items-center gap-4 rounded-[28px] p-4 text-left transition-[filter] ${perigo ? 'bg-erro text-erro-tinta' : 'bg-aba'} hover:brightness-95 dark:hover:brightness-125`
  const dentro = (
    <>
      <span className={`grid size-12 shrink-0 place-items-center rounded-full ${perigo ? '' : 'bg-fundo'}`}><Icone size={20} /></span>
      <span className="min-w-0 flex-1">
        <b className="block break-words">{nome}</b>
        {texto && <span className={`mt-0.5 block text-[15px] break-words ${perigo ? '' : 'text-suave'}`}>{texto}</span>}
      </span>
      <ChevronRight size={20} className="shrink-0 opacity-60" />
    </>
  )
  return 'para' in acao ? <Link to={acao.para} className={className}>{dentro}</Link> : <button type="button" className={className} onClick={acao.aoClicar}>{dentro}</button>
}
