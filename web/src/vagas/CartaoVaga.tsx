import { ChevronRight } from 'lucide-react'
import { createElement, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { iconeDo } from '../perfil/icones'
import { instrumentos, lugar, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Combina } from './Combina'

const Selo = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-(--t-selo) px-3 py-1 text-[15px] font-bold text-(--t-selo-tinta)">{children}</span>

const cobre = 'after:absolute after:inset-0 after:rounded-[28px]'

export function CartaoVaga({ vaga, daBanda, children }: { vaga: Vaga; daBanda?: boolean; children?: ReactNode }) {
  const { t, idioma } = usePreferencias()
  const [busca] = useSearchParams()
  return (
    <li className="surge relative flex flex-col rounded-[28px] bg-aba p-5 transition-[filter] has-[a:hover]:brightness-95 dark:has-[a:hover]:brightness-125 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-fundo">{createElement(iconeDo(vaga.instrumento), { size: 22 })}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl break-words">
            {/* O link cobre o cartão inteiro. A vaga dos outros abre por cima da lista */}
            {daBanda ? <Link className={cobre} to={`/vagas/${vaga.id}`}>{vaga.titulo}</Link> : <Link className={cobre} to={`?${new URLSearchParams({ ...Object.fromEntries(busca), vaga: String(vaga.id) })}`}>{vaga.titulo}</Link>}
          </h2>
          <p className="mt-2 text-wrap break-words text-suave">{[...(daBanda ? [noIdioma(vaga.instrumento, instrumentos, idioma)] : [vaga.banda.nome, vaga.banda.generoMusical]), lugar(vaga)].filter(Boolean).join(' · ')}</p>
        </div>
        <ChevronRight size={22} className="shrink-0 text-suave" />
      </div>
      {vaga.combina && <Combina dados={vaga.combina} />}
      <div className="mt-3 flex flex-wrap gap-1.5 empty:hidden">
        {vaga.candidatura && <Selo>{t.vagas.situacoes[vaga.candidatura.status]}</Selo>}
        {vaga.pendentes !== null && !vaga.aberta && <Selo>{vaga.status === 'ABERTA' ? t.vagas.venceu : t.vagas.status[vaga.status]}</Selo>}
        {Boolean(vaga.pendentes) && <Selo>{t.vagas.esperando}: {vaga.pendentes}</Selo>}
      </div>
      {children}
    </li>
  )
}
