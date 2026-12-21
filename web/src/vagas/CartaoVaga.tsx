import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Vaga } from '../api/cliente'
import { lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Combina } from './Combina'

const Selo = ({ children }: { children: ReactNode }) => <span className="rounded-full bg-(--t-selo) px-3 py-1 text-[15px] font-bold text-(--t-selo-tinta)">{children}</span>

export function CartaoVaga({ vaga, children }: { vaga: Vaga; children?: ReactNode }) {
  const { t } = usePreferencias()
  return (
    <li className="surge relative flex flex-col rounded-[28px] bg-aba p-5 transition-transform duration-300 has-[a:hover]:-translate-y-1 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl break-words">
            {/* O link cobre o cartão inteiro */}
            <Link className="after:absolute after:inset-0 after:rounded-[28px]" to={`/vagas/${vaga.id}`}>{vaga.titulo}</Link>
          </h2>
          <p className="mt-2 text-wrap break-words text-suave">{[vaga.banda.nome, vaga.banda.generoMusical, lugar(vaga)].filter(Boolean).join(' · ')}</p>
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
