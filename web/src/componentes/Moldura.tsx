import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { pareceLogado, useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoLink } from './Botao'

export function Topo({ children }: { children?: ReactNode }) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  return (
    <nav className="mx-auto flex max-w-[1340px] items-center gap-2 px-[max(5vw,16px)] py-4 md:gap-5">
      <Link className="mr-auto py-2 text-xl whitespace-nowrap font-[850] tracking-tight" to="/">Music Makers</Link>
      {children}
      {usuario || (usuario === undefined && pareceLogado()) ? (
        <Link className="py-2.5 font-semibold" to="/painel">{t.abrirPainel}</Link>
      ) : (
        <>
          <Link className="py-2.5 font-semibold" to="/entrar">{t.entrar}</Link>
          <BotaoLink className="max-md:hidden" to="/cadastro">{t.criarConta}</BotaoLink>
        </>
      )}
    </nav>
  )
}

export function Chamada() {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  if (usuario && !usuario.demonstracao) return null
  return (
    <section className="m-3 rounded-secao bg-destaque px-5 py-[clamp(70px,11vw,160px)] text-center text-destaque-tinta transition-colors duration-500">
      <div className="rola">
        <h2 className="mx-auto mb-8 max-w-[11ch] text-chamada">{t.inicio.chamada}</h2>
        <BotaoLink className="!bg-white !text-destaque" to="/cadastro">{t.criarContaGratis}</BotaoLink>
      </div>
    </section>
  )
}

export function Rodape() {
  const { t } = usePreferencias()
  return (
    <footer className="flex flex-wrap items-center gap-x-7 gap-y-3 px-[max(5vw,20px)] pt-6 pb-9 text-[15px]">
      <Link className="py-2" to="/sobre">{t.sobre}</Link>
      <Link className="py-2" to="/privacidade">{t.privacidade.titulo}</Link>
      <Link className="py-2" to="/termos">{t.termos.titulo}</Link>
      <a className="py-2" href="mailto:contato@vicentebrenner.com">{t.contato}</a>
    </footer>
  )
}
