import { LogIn, LogOut, ShieldAlert } from 'lucide-react'
import { useEffect } from 'react'
import { api, tenta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { EntrarComGoogle } from '../conta/BotaoGoogle'

type Sessao = { email: string }
type Registro = { id: number; email: string | null; acao: 'ENTROU' | 'SAIU' | 'RECUSADO'; criadoEm: string }

const ACOES = {
  ENTROU: { texto: 'entrou', Icone: LogIn },
  SAIU: { texto: 'saiu', Icone: LogOut },
  RECUSADO: { texto: 'tentou entrar e foi recusada', Icone: ShieldAlert },
}
const quando = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })

const guarda = (sessao: Sessao | null) => void memoria.setQueryData(['/sessao'], sessao)
const fecha = () => {
  guarda(null)
  memoria.removeQueries({ predicate: (busca) => busca.queryKey[0] !== '/sessao' })
}

export function Admin() {
  const { dados: sessao, falhou, recarrega } = useBusca<Sessao | null>('/sessao')
  useEffect(() => {
    addEventListener('sessao-expirada', fecha)
    return () => removeEventListener('sessao-expirada', fecha)
  }, [])

  if (sessao === undefined) {
    return <main className="mx-auto max-w-xl px-5 py-10">{falhou ? <Falha tentar={() => void recarrega()} /> : <Carregando className="" />}</main>
  }
  if (!sessao) return <Entrada />

  return (
    <div className="mx-auto max-w-[1000px] px-[max(5vw,16px)] pb-16">
      <header className="flex items-center gap-4 py-4">
        <b className="mr-auto text-xl font-[850] tracking-tight whitespace-nowrap">Music Makers</b>
        <span className="min-w-0 truncate text-[15px] text-suave max-sm:hidden">{sessao.email}</span>
        <button className={`${estiloLeve} bg-aba`} onClick={() => void tenta(api('DELETE', '/sessao').then(fecha))}>
          <LogOut size={18} aria-hidden="true" /> Sair
        </button>
      </header>
      <main className="pt-6">
        <Registros />
      </main>
    </div>
  )
}

function Entrada() {
  return (
    <main className="surge mx-auto grid min-h-svh w-full max-w-[400px] content-center gap-6 px-5 py-10 text-center">
      <img className="mx-auto" src="/favicon.svg?v=2" alt="" width={72} height={72} />
      <h1 className="text-[clamp(2.5rem,5vw,3.5rem)]">Área de admin</h1>
      <p className="text-suave">Entre com a conta Google autorizada.</p>
      <EntrarComGoogle
        envia={async (credential) => guarda(await api<Sessao>('POST', '/sessao', { credential }))}
        semGoogle={<p role="alert">O Google não abriu. Recarregue a página.</p>}
      />
    </main>
  )
}

function Registros() {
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
