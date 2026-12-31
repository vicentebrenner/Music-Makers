import { CalendarDays, Ellipsis, Handshake, Home, Lock, Megaphone, Music, Settings, ShieldCheck, Users, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { tenta, type MinhaBanda, type Modulo } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Sino } from '../avisos/Sino'
import { useAvisos } from '../avisos/useAvisos'
import type { ValorBanda } from '../banda/contexto'
import { SeletorBanda } from '../banda/SeletorBanda'
import { SemBanda } from '../banda/SemBanda'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Foto } from '../componentes/Foto'
import { estiloIcone as estiloRedondo } from '../componentes/estilos'
import { Janela } from '../componentes/Janela'
import { Logo } from '../componentes/Logo'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { JanelaConvite, JanelaLink } from '../convite/Janelas'
import { abreAdmin } from '../conta/abreAdmin'
import { AvisoDemo } from '../conta/BotaoDemo'
import { Atualizando } from '../componentes/Atualizando'
import { SemInternet } from '../componentes/SemInternet'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { useCor } from '../preferencias/useCor'

const vaiAoAdmin = () => void tenta(abreAdmin())
const modulos: Record<string, Exclude<Modulo, 'agenda' | 'membros'> | undefined> = { '/repertorio': 'repertorio', '/caixa': 'financeiro', '/negociacoes': 'negociacoes' }

export function MolduraPainel() {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const { pathname } = useLocation()
  const vai = useNavigate()
  const conteudo = useRef<HTMLElement>(null)
  const { dados: bandas, falhou, recarrega } = useBusca<MinhaBanda[]>(usuario ? '/bandas' : null)
  const [escolhida, setEscolhida] = useState(() => Number(localStorage.getItem('banda')))
  // Já pede o painel da última banda usada, sem esperar a lista de bandas
  useBusca(usuario?.pronto && escolhida && pathname === '/painel' ? `/painel?banda=${escolhida}` : null)
  const banda = bandas?.find((b) => b.banda.id === escolhida) ?? bandas?.[0]
  useEffect(() => {
    if (banda) localStorage.setItem('banda', String(banda.banda.id))
  }, [banda])
  useCor(banda?.banda.cor)
  const avisos = useAvisos(usuario?.pronto ?? false)
  // O convite que abre por cima da tela: do sininho, pela banda, ou do link, pelo endereço
  const [convite, setConvite] = useState<number>()
  const [busca, setBusca] = useSearchParams()
  const link = pathname === '/painel' && busca.get('convite')
  const [mais, setMais] = useState(false)
  if (!usuario) return null
  // Sem banda nem perfil ainda dá para sair ou excluir a conta
  if (!usuario.pronto && pathname !== '/configuracoes') return <Navigate to="/comeco" replace />

  const valor: ValorBanda = {
    banda,
    bandas: bandas ?? [],
    pode: (modulo) => banda?.modulos.includes(modulo) ?? false,
    escolhe: (id) => {
      localStorage.setItem('banda', String(id))
      setEscolhida(id)
      if (pathname.startsWith('/agenda/')) void vai('/agenda')
    },
  }

  const itens = [
    { para: '/painel', nome: t.painel.inicio, Icone: Home },
    { para: '/agenda', nome: t.agenda.titulo, Icone: CalendarDays },
    ...(valor.pode('repertorio') ? [{ para: '/repertorio', nome: t.repertorio.menu, Icone: Music }] : []),
    ...(valor.pode('financeiro') ? [{ para: '/caixa', nome: t.caixa.titulo, Icone: Wallet }] : []),
    ...(valor.pode('negociacoes') ? [{ para: '/negociacoes', nome: t.negociacoes.titulo, Icone: Handshake }] : []),
    { para: '/vagas', nome: t.vagas.titulo, Icone: Megaphone },
    ...(banda ? [{ para: '/banda', nome: t.config.banda, Icone: Users }] : []),
  ]
  const modulo = modulos[pathname]
  // O menu depende da banda: antes dela, os itens entrariam aos poucos
  const pronto = bandas !== undefined || falhou
  // No celular cabem quatro na barra; o resto fica em "Mais"
  const resto = itens.slice(4)
  const doMais = [...resto.map((i) => i.para), '/perfil', '/configuracoes']
  const sino = <Sino dados={avisos} escolheBanda={(id) => bandas?.some((b) => b.banda.id === id) && valor.escolhe(id)} abreConvite={setConvite} />
  const estiloMais = 'flex min-h-14 items-center gap-4 rounded-lg px-5 text-lg font-bold aria-[current=page]:bg-aba'
  const estiloAba = 'group grid min-h-16 min-w-0 flex-1 place-content-center justify-items-center gap-0.5 text-[12px] font-semibold text-suave aria-[current=page]:text-tinta'
  const estiloIcone = 'rounded-lg px-4 py-1 transition-colors group-aria-[current=page]:bg-(--t-selo) group-aria-[current=page]:text-(--t-selo-tinta)'

  return (
    <div className="min-h-svh md:grid md:grid-cols-[260px_1fr]">
      <button className="fixed top-3 left-3 z-20 -translate-y-24 rounded-lg bg-botao px-5 py-3 font-bold text-botao-tinta focus:translate-y-0" onClick={() => conteudo.current?.focus()}>{t.painel.pular}</button>
      <aside className="sticky top-0 flex h-svh flex-col border-r border-linha bg-aba p-5 max-md:hidden">
        <div className="flex items-center justify-between gap-2">
          <Logo className="!gap-2 !text-[1.2rem]" />
          {sino}
        </div>
        <div className="mt-5 grid">{pronto ? <SeletorBanda {...valor} /> : <i className="h-13" />}</div>
        <nav className="mt-5 grid gap-1">
          {!pronto && <Carregando quantos={6} className="*:!h-12" />}
          {pronto && itens.map(({ para, nome, Icone }) => (
            <NavLink
              key={para}
              to={para}
              className="flex min-h-12 items-center gap-3 rounded-lg px-4 font-semibold transition-colors hover:bg-fundo aria-[current=page]:bg-(--t-selo) aria-[current=page]:text-(--t-selo-tinta)"
            >
              <Icone size={20} /> {nome}
            </NavLink>
          ))}
          {pronto && usuario.admin && <button className="flex min-h-12 items-center gap-3 rounded-lg px-4 font-semibold transition-colors hover:bg-fundo" onClick={vaiAoAdmin}><ShieldCheck size={20} /> {t.painel.admin}</button>}
        </nav>
        <div className="mt-auto flex items-center gap-1 rounded-lg bg-fundo p-1.5">
          <NavLink to="/perfil" className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg pr-3 pl-1 transition-colors hover:bg-aba aria-[current=page]:bg-aba" title={t.perfil.titulo}>
            <Foto foto={usuario.foto} className="size-9" />
            <b className="line-clamp-2 min-w-0 text-[15px] leading-tight break-words">{usuario.nome}</b>
          </NavLink>
          <NavLink to="/configuracoes" className={`${estiloRedondo} hover:!bg-aba aria-[current=page]:bg-aba`} title={t.painel.configuracoes} aria-label={t.painel.configuracoes}><Settings size={20} /></NavLink>
        </div>
      </aside>

      <main ref={conteudo} tabIndex={-1} className={`mx-auto min-w-0 outline-none w-full ${pathname === '/negociacoes' ? 'max-w-[1500px]' : 'max-w-[1100px]'} px-4 pt-4 pb-32 md:px-10 md:py-10`}>
        <div className="mb-5 flex items-center gap-2 md:hidden">
          <div className="grid min-w-0 flex-1">{banda ? <SeletorBanda {...valor} /> : <Logo />}</div>
          {sino}
        </div>
        <AvisoDemo />
        <SemInternet />
        <Atualizando />
        {falhou && <Falha tentar={recarrega} />}
        {!pronto && <Carregando />}
        {bandas && (modulo && !valor.pode(modulo) ? (
          <>
            <Titulo texto={t[modulo === 'financeiro' ? 'caixa' : modulo].titulo} />
            {banda ? <Vazio Icone={Lock} texto={t.painel.pecaAcesso} /> : <SemBanda Icone={Lock} escolhe={valor.escolhe} />}
          </>
        ) : (
          <Outlet key={banda?.banda.id} context={valor} />
        ))}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-linha bg-aba pb-[env(safe-area-inset-bottom)] md:hidden">
        {pronto && itens.slice(0, 4).map(({ para, nome, Icone }) => (
          <NavLink key={para} to={para} className={estiloAba}>
            <span className={estiloIcone}><Icone size={22} /></span>
            {nome}
          </NavLink>
        ))}
        <button className={`${estiloAba} ${pronto ? '' : 'invisible'}`} aria-current={doMais.some((para) => pathname.startsWith(para)) ? 'page' : undefined} onClick={() => setMais(true)}>
          <span className={estiloIcone}><Ellipsis size={22} /></span>
          {t.painel.mais}
        </button>
      </nav>

      {convite !== undefined && <JanelaConvite bandaId={convite} escolheBanda={valor.escolhe} aoFechar={() => setConvite(undefined)} />}
      {link && <JanelaLink token={link} escolheBanda={valor.escolhe} aoFechar={() => setBusca({}, { replace: true })} />}
      {mais && (
        <Janela titulo={t.painel.mais} aoFechar={() => setMais(false)}>
          <nav className="grid gap-1">
            {resto.map(({ para, nome, Icone }) => (
              <NavLink key={para} to={para} className={estiloMais} onClick={() => setMais(false)}>
                <Icone size={22} /> {nome}
              </NavLink>
            ))}
            <NavLink to="/perfil" className={estiloMais} onClick={() => setMais(false)}><Foto foto={usuario.foto} className="-mx-1.5 size-9" /> {t.perfil.titulo}</NavLink>
            <NavLink to="/configuracoes" className={estiloMais} onClick={() => setMais(false)}><Settings size={22} /> {t.painel.configuracoes}</NavLink>
            {usuario.admin && <button className={estiloMais} onClick={vaiAoAdmin}><ShieldCheck size={22} /> {t.painel.admin}</button>}
          </nav>
        </Janela>
      )}
    </div>
  )
}
