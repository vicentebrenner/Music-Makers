import { Archive, Ban, Download, EyeOff, LogIn, LogOut, MailCheck, Megaphone, MonitorX, ShieldAlert, Undo2 } from 'lucide-react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { quando } from './comum'

type Registro = { id: number; email: string | null; acao: keyof typeof ACOES; alvo: string | null; criadoEm: string }

const ACOES = {
  ENTROU: { texto: 'entrou', Icone: LogIn },
  SAIU: { texto: 'saiu', Icone: LogOut },
  RECUSADO: { texto: 'tentou entrar e foi recusada', Icone: ShieldAlert },
  SUSPENDEU: { texto: 'suspendeu', Icone: Ban },
  REATIVOU: { texto: 'reativou', Icone: Undo2 },
  ENCERROU_SESSOES: { texto: 'encerrou as sessões de', Icone: MonitorX },
  REENVIOU_CONFIRMACAO: { texto: 'reenviou a confirmação para', Icone: MailCheck },
  TIROU_DO_AR: { texto: 'tirou do ar', Icone: EyeOff },
  LIBEROU: { texto: 'liberou', Icone: Undo2 },
  ARQUIVOU_DENUNCIA: { texto: 'arquivou a denúncia', Icone: Archive },
  EXPORTOU: { texto: 'baixou a planilha de usuários', Icone: Download },
  AVISOU: { texto: 'avisou todos:', Icone: Megaphone },
}
const SEM_ALVO = ['ENTROU', 'SAIU', 'RECUSADO', 'EXPORTOU']

export function Registros() {
  const { dados, falhou, recarrega } = useBusca<Registro[]>('/registros')
  return (
    <>
      <Titulo texto="Registro" descricao="Tudo o que você e o outro admin fizeram aqui, do mais novo para o mais antigo. Mostra os últimos 100, e ninguém consegue apagar." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!dados && !falhou && <Carregando className="" />}
      {dados && (
        <ul className="rounded-[28px] bg-aba px-4 sm:px-5">
          {dados.map(({ id, email, acao, alvo, criadoEm }) => {
            const { texto, Icone } = ACOES[acao]
            return (
              <li key={id} className="flex items-center gap-3 border-t-2 border-fundo py-4 first:border-0 sm:gap-4">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full ${acao === 'RECUSADO' ? 'bg-erro text-erro-tinta' : 'bg-fundo'}`}>
                  <Icone size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 sm:flex sm:items-center sm:justify-between sm:gap-4">
                  <p className="min-w-0 break-words"><b>{email ?? 'Uma conta sem acesso'}</b> {texto} {!SEM_ALVO.includes(acao) && <b>{alvo ?? 'uma conta excluída'}</b>}</p>
                  <time dateTime={criadoEm} className="shrink-0 text-[15px] text-suave">{quando(criadoEm)}</time>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
