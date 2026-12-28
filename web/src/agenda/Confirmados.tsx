import type { Evento } from '../api/cliente'
import { Foto } from '../componentes/Foto'
import { usePreferencias } from '../preferencias/contexto'

const MOSTRA = 5

// As fotos de quem vai e uma barrinha. Quem não cuida da agenda vê só a quantidade
export function Confirmados({ evento: { confirmados, pessoas }, className = '', trilho = 'bg-fundo', barra = 'bg-entrada' }: { evento: Pick<Evento, 'confirmados' | 'pessoas'>; className?: string; trilho?: string; barra?: string }) {
  const { t } = usePreferencias()
  const vao = pessoas?.filter((p) => p.resposta === 'VOU') ?? []
  return (
    <div className={`flex items-center gap-2 sm:gap-3 ${className}`}>
      {vao.length > 0 && <span className="flex -space-x-2">{vao.slice(0, MOSTRA).map((p, i) => <Foto key={i} foto={p.foto} className="size-8" />)}</span>}
      <div className="min-w-0">
        <p className="text-[15px] font-semibold">{confirmados}{pessoas && ` ${t.agenda.de} ${pessoas.length}`} {t.agenda.confirmados}</p>
        {pessoas && <div className={`mt-1 h-1.5 w-full overflow-hidden rounded-full ${trilho}`}><i className={`block h-full rounded-full transition-[width] duration-500 ${barra}`} style={{ width: `${(confirmados / Math.max(1, pessoas.length)) * 100}%` }} /></div>}
      </div>
    </div>
  )
}
