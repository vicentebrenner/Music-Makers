import { AppWindow, ChartColumn, Ellipsis, Home, LogOut, Megaphone, MessageSquareText, ServerCog, ShieldAlert, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore, type ComponentType } from 'react'
import { api, tenta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Janela } from '../componentes/Janela'
import { Simbolo } from '../componentes/Logo'
import { EntrarComGoogle } from '../conta/BotaoGoogle'
import { Comunicado } from './Comunicado'
import { Denuncias } from './Denuncias'
import { Feedbacks } from './Feedbacks'
import { Inicio } from './Inicio'
import { Bandas, Publicos, Usuarios } from './Listas'
import { Registros } from './Registros'
import { Saude } from './Saude'
import { Uso } from './Uso'
import { VisaoGeral } from './VisaoGeral'

type Sessao = { email: string }
type Grupo = { nome: string; Icone: LucideIcon; telas: [ancora: string, nome: string, Tela: ComponentType][] }

const GRUPOS: Grupo[] = [
  { nome: 'Início', Icone: Home, telas: [['', 'Início', Inicio]] },
  { nome: 'Pessoas', Icone: Users, telas: [['#usuarios', 'Usuários', Usuarios], ['#bandas', 'Bandas', Bandas]] },
  { nome: 'Moderação', Icone: ShieldAlert, telas: [['#denuncias', 'Denúncias', Denuncias], ['#publico', 'Público', Publicos]] },
  { nome: 'Números', Icone: ChartColumn, telas: [['#numeros', 'Visão geral', VisaoGeral], ['#uso', 'Uso', Uso]] },
  { nome: 'Feedbacks', Icone: MessageSquareText, telas: [['#feedbacks', 'Feedbacks', Feedbacks]] },
  { nome: 'Sistema', Icone: ServerCog, telas: [['#saude', 'Saúde', Saude], ['#registro', 'Registro', Registros]] },
  { nome: 'Avisar', Icone: Megaphone, telas: [['#avisar', 'Avisar', Comunicado]] },
]
// No celular cabem quatro na barra de baixo; o resto fica em "Mais"
const NA_BARRA = 4

const ouveAncora = (muda: () => void) => {
  addEventListener('hashchange', muda)
  return () => removeEventListener('hashchange', muda)
}

const guarda = (sessao: Sessao | null) => void memoria.setQueryData(['/sessao'], sessao)
const fecha = () => {
  guarda(null)
  memoria.removeQueries({ predicate: (busca) => busca.queryKey[0] !== '/sessao' })
}
const sai = () => void tenta(api('DELETE', '/sessao').then(fecha))

export function Admin() {
  const { dados: sessao, falhou, recarrega } = useBusca<Sessao | null>('/sessao')
  const { dados: denuncias } = useBusca<number>(sessao ? '/denuncias/total' : null)
  const ancora = useSyncExternalStore(ouveAncora, () => location.hash)
  const [mais, setMais] = useState(false)
  useEffect(() => {
    addEventListener('sessao-expirada', fecha)
    return () => removeEventListener('sessao-expirada', fecha)
  }, [])
  useEffect(() => void scrollTo(0, 0), [ancora])

  if (sessao === undefined) {
    return <main className="mx-auto max-w-xl px-5 py-10">{falhou ? <Falha tentar={() => void recarrega()} /> : <Carregando className="" />}</main>
  }
  if (!sessao) return <Entrada />

  const grupo = GRUPOS.find((g) => g.telas.some(([a]) => a === ancora)) ?? GRUPOS[0]
  const [, nome, Tela] = grupo.telas.find(([a]) => a === ancora) ?? grupo.telas[0]
  const numeroDe = (g: Grupo) => g.nome === 'Moderação' && Boolean(denuncias) && <b className="grid h-6 min-w-6 place-items-center rounded-full bg-destaque px-1.5 text-[13px] text-destaque-tinta">{denuncias}</b>
  const linhas = (grupos: Grupo[], estilo: string) =>
    grupos.map((g) => (
      <a key={g.nome} href={g.telas[0][0] || '#'} aria-current={g === grupo ? 'page' : undefined} className={estilo} onClick={() => setMais(false)}>
        <g.Icone size={20} aria-hidden="true" /> <span className="flex-1">{g.nome}</span> {numeroDe(g)}
      </a>
    ))
  const estiloLinha = 'flex min-h-12 w-full items-center gap-3 rounded-lg px-4 text-left font-semibold transition-colors hover:bg-aba aria-[current=page]:bg-botao aria-[current=page]:text-botao-tinta'
  const saidas = (
    <>
      <a href="/painel" className={estiloLinha}><AppWindow size={20} aria-hidden="true" /> Abrir o app</a>
      <button className={estiloLinha} onClick={sai}><LogOut size={20} aria-hidden="true" /> Sair</button>
    </>
  )
  const estiloAba = 'relative grid min-h-16 min-w-0 flex-1 place-content-center justify-items-center gap-0.5 text-[12px] font-semibold text-suave aria-[current=page]:text-tinta [&>span]:rounded-lg [&>span]:px-4 [&>span]:py-1 aria-[current=page]:[&>span]:bg-aba'

  return (
    <div className="min-h-svh md:grid md:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 flex h-svh flex-col overflow-y-auto p-5 max-md:hidden">
        <b className="flex items-center gap-2.5 text-[1.375rem] font-extrabold tracking-tight"><Simbolo /> Admin</b>
        <nav aria-label="Telas do admin" className="mt-7 grid gap-1">{linhas(GRUPOS, estiloLinha)}</nav>
        <div className="mt-auto grid gap-1 pt-6">
          <p className="px-4 pb-1 text-[15px] leading-snug break-words text-suave">{sessao.email.split('@')[0]}<wbr />@{sessao.email.split('@')[1]}</p>
          {saidas}
        </div>
      </aside>

      <main className="mx-auto w-full max-w-[1100px] px-4 pt-6 pb-32 md:px-10 md:py-10">
        {grupo.telas.length > 1 && (
          <nav aria-label={grupo.nome} className="mb-7 flex rounded-lg bg-aba p-1.5 md:w-fit">
            {grupo.telas.map(([a, titulo]) => (
              <a key={a} href={a} aria-current={titulo === nome ? 'page' : undefined} className="flex min-h-12 flex-1 items-center justify-center rounded-lg px-5 font-bold whitespace-nowrap transition-colors aria-[current=page]:bg-botao aria-[current=page]:text-botao-tinta">{titulo}</a>
            ))}
          </nav>
        )}
        <Tela />
      </main>

      <nav aria-label="Telas do admin" className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-aba bg-fundo pb-[env(safe-area-inset-bottom)] md:hidden">
        {GRUPOS.slice(0, NA_BARRA).map((g) => (
          <a key={g.nome} href={g.telas[0][0] || '#'} aria-current={g === grupo ? 'page' : undefined} className={estiloAba}>
            <span><g.Icone size={22} aria-hidden="true" /></span>
            {g.nome}
            <i className="absolute top-1 left-[calc(50%+0.25rem)] not-italic">{numeroDe(g)}</i>
          </a>
        ))}
        <button className={estiloAba} aria-current={GRUPOS.indexOf(grupo) >= NA_BARRA ? 'page' : undefined} onClick={() => setMais(true)}>
          <span><Ellipsis size={22} aria-hidden="true" /></span>
          Mais
        </button>
      </nav>
      {mais && (
        <Janela titulo="Mais" aoFechar={() => setMais(false)}>
          <nav aria-label="Mais telas" className="grid gap-1">{linhas(GRUPOS.slice(NA_BARRA), estiloLinha)}{saidas}</nav>
        </Janela>
      )}
    </div>
  )
}

function Entrada() {
  return (
    <main className="surge mx-auto grid min-h-svh w-full max-w-[400px] content-center gap-6 px-5 py-10 text-center">
      <img className="mx-auto" src="/favicon.svg?v=2" alt="" width={72} height={72} />
      <h1 className="text-[clamp(2.5rem,5vw,3.5rem)]">Administração</h1>
      <p className="text-suave">Entre com a conta Google autorizada. A entrada vale por 24 horas.</p>
      <EntrarComGoogle
        envia={async (credential) => guarda(await api<Sessao>('POST', '/sessao', { credential }))}
        semGoogle={<p role="alert">O Google não abriu. Recarregue a página.</p>}
      />
    </main>
  )
}
