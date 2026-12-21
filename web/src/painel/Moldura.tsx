import { CalendarDays, Home, LogOut, Settings } from 'lucide-react'
import { Link, Navigate, NavLink, Outlet } from 'react-router'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

export function MolduraPainel() {
  const { t } = usePreferencias()
  const { usuario, sai } = useSessao()
  if (!usuario) return null
  if (!usuario.pronto) return <Navigate to="/comeco" replace />

  const itens = [
    { para: '/painel', nome: t.painel.inicio, Icone: Home },
    { para: '/agenda', nome: t.agenda.titulo, Icone: CalendarDays },
    { para: '/configuracoes', nome: t.painel.configuracoes, Icone: Settings },
  ]

  return (
    <div className="min-h-svh md:grid md:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 flex h-svh flex-col p-5 max-md:hidden">
        <Link className="px-4 py-2 text-xl font-[850] tracking-tight" to="/">Music Makers</Link>
        <nav className="mt-8 grid gap-1">
          {itens.map(({ para, nome, Icone }) => (
            <NavLink
              key={para}
              to={para}
              className="flex min-h-12 items-center gap-3 rounded-full px-4 font-semibold transition-colors hover:bg-aba aria-[current=page]:bg-botao aria-[current=page]:text-botao-tinta"
            >
              <Icone size={20} /> {nome}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-3xl bg-aba p-4">
          <div className="min-w-0 flex-1">
            <b className="block truncate">{usuario.nome}</b>
            <span className="block truncate text-[15px] text-suave">{usuario.email}</span>
          </div>
          <button className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-fundo" aria-label={t.painel.sair} title={t.painel.sair} onClick={sai}>
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-[1100px] px-4 pt-6 pb-32 md:px-10 md:py-10">
        <Outlet />
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-aba bg-fundo pb-[env(safe-area-inset-bottom)] md:hidden">
        {itens.map(({ para, nome, Icone }) => (
          <NavLink key={para} to={para} className="group grid min-h-16 flex-1 place-content-center justify-items-center gap-0.5 text-[13px] font-semibold text-suave aria-[current=page]:text-tinta">
            <span className="rounded-full px-5 py-1 transition-colors group-aria-[current=page]:bg-aba">
              <Icone size={22} />
            </span>
            {nome}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
