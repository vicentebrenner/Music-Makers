import { LogIn, LogOut, ShieldAlert } from 'lucide-react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'

type Registro = { id: number; email: string | null; acao: 'ENTROU' | 'SAIU' | 'RECUSADO'; criadoEm: string }

const ACOES = {
  ENTROU: { texto: 'entrou', Icone: LogIn },
  SAIU: { texto: 'saiu', Icone: LogOut },
  RECUSADO: { texto: 'tentou entrar e foi recusada', Icone: ShieldAlert },
}
const quando = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })

export function Registros() {
  const { dados, falhou, recarrega } = useBusca<Registro[]>('/registros')
  return (
    <>
      <Titulo texto="Registro" descricao="O que foi feito na área de admin. Ninguém apaga." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!dados && !falhou && <Carregando className="" />}
      {dados && (
        <ul className="rounded-[28px] bg-aba px-4 sm:px-5">
          {dados.map(({ id, email, acao, criadoEm }) => {
            const { texto, Icone } = ACOES[acao]
            return (
              <li key={id} className="flex items-center gap-3 border-t-2 border-fundo py-4 first:border-0 sm:gap-4">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full ${acao === 'RECUSADO' ? 'bg-erro text-erro-tinta' : 'bg-fundo'}`}>
                  <Icone size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                  <p className="min-w-0 break-words"><b>{email ?? 'Uma conta sem acesso'}</b> {texto}</p>
                  <time dateTime={criadoEm} className="shrink-0 text-[15px] text-suave">{quando.format(new Date(criadoEm))}</time>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
