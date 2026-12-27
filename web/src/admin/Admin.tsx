import { LogOut } from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { api, tenta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { EntrarComGoogle } from '../conta/BotaoGoogle'
import { Comunicado } from './Comunicado'
import { Denuncias } from './Denuncias'
import { Bandas, Publicos, Usuarios } from './Listas'
import { Registros } from './Registros'
import { Saude } from './Saude'
import { Uso } from './Uso'
import { VisaoGeral } from './VisaoGeral'

type Sessao = { email: string }

const TELAS = [
  { ancora: '', nome: 'Visão geral', Tela: VisaoGeral },
  { ancora: '#usuarios', nome: 'Usuários', Tela: Usuarios },
  { ancora: '#bandas', nome: 'Bandas', Tela: Bandas },
  { ancora: '#denuncias', nome: 'Denúncias', Tela: Denuncias },
  { ancora: '#publico', nome: 'Público', Tela: Publicos },
  { ancora: '#avisar', nome: 'Avisar', Tela: Comunicado },
  { ancora: '#uso', nome: 'Uso', Tela: Uso },
  { ancora: '#saude', nome: 'Saúde', Tela: Saude },
  { ancora: '#registro', nome: 'Registro', Tela: Registros },
]
const ouveAncora = (muda: () => void) => {
  addEventListener('hashchange', muda)
  return () => removeEventListener('hashchange', muda)
}

const guarda = (sessao: Sessao | null) => void memoria.setQueryData(['/sessao'], sessao)
const fecha = () => {
  guarda(null)
  memoria.removeQueries({ predicate: (busca) => busca.queryKey[0] !== '/sessao' })
}

export function Admin() {
  const { dados: sessao, falhou, recarrega } = useBusca<Sessao | null>('/sessao')
  const { dados: denuncias } = useBusca<number>(sessao ? '/denuncias/total' : null)
  const ancora = useSyncExternalStore(ouveAncora, () => location.hash)
  const abas = useRef<HTMLElement>(null)
  // No celular as telas não cabem na largura: a escolhida vem para a vista
  useEffect(() => {
    abas.current?.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [ancora, sessao])
  useEffect(() => {
    addEventListener('sessao-expirada', fecha)
    return () => removeEventListener('sessao-expirada', fecha)
  }, [])

  if (sessao === undefined) {
    return <main className="mx-auto max-w-xl px-5 py-10">{falhou ? <Falha tentar={() => void recarrega()} /> : <Carregando className="" />}</main>
  }
  if (!sessao) return <Entrada />

  const { nome, Tela } = TELAS.find((t) => t.ancora === ancora) ?? TELAS[0]
  return (
    <div className="mx-auto max-w-[1100px] px-[max(4vw,16px)] pb-16">
      <header className="flex items-center gap-4 py-4">
        <b className="mr-auto text-xl font-[850] tracking-tight whitespace-nowrap">Music Makers</b>
        <span className="min-w-0 truncate text-[15px] text-suave max-sm:hidden">{sessao.email}</span>
        <button className={`${estiloLeve} bg-aba`} onClick={() => void tenta(api('DELETE', '/sessao').then(fecha))}>
          <LogOut size={18} aria-hidden="true" /> Sair
        </button>
      </header>
      <nav ref={abas} aria-label="Telas do admin" className="-mx-[max(4vw,16px)] flex gap-2 overflow-x-auto px-[max(4vw,16px)] py-2">
        {TELAS.map((t) => (
          <a key={t.nome} href={t.ancora || '#'} aria-current={t.nome === nome ? 'page' : undefined} className={`${estiloLeve} shrink-0 bg-aba aria-[current]:bg-botao aria-[current]:text-botao-tinta`}>
            {t.nome}
            {t.Tela === Denuncias && Boolean(denuncias) && <b className="grid h-6 min-w-6 place-items-center rounded-full bg-destaque px-1.5 text-[13px] text-destaque-tinta">{denuncias}</b>}
          </a>
        ))}
      </nav>
      <main className="pt-8">
        <Tela />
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
