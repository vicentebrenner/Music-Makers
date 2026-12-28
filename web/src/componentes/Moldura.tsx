import { Link } from 'react-router'
import { jaTeveConta, pareceLogado, useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Atalhos } from './Atalhos'
import { BotaoLink } from './Botao'
import { Logo } from './Logo'

const ano = new Date().getFullYear()
const estiloTopo = 'inline-flex min-h-11 items-center rounded-full px-4 font-semibold transition-colors hover:bg-aba max-sm:px-3 max-[359px]:px-2'

export function Topo() {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const dentro = usuario || (usuario === undefined && pareceLogado())
  const doisBotoes = !dentro && !jaTeveConta()
  return (
    <nav className="mx-auto flex w-full max-w-[1340px] items-center gap-1 px-[max(5vw,16px)] py-4 md:gap-2">
      <Logo className="mr-auto lg:mr-8" soSimbolo="max-sm:hidden" />
      <div className="mr-auto flex gap-1 max-lg:hidden">
        <Link className={estiloTopo} to="/#app">{t.recursos}</Link>
        <Link className={estiloTopo} to="/#quem">{t.comoFunciona}</Link>
        <Link className={estiloTopo} to="/sobre">{t.sobre}</Link>
      </div>
      <Atalhos />
      {dentro && <BotaoLink to="/painel">{t.inicio.abrirApp}</BotaoLink>}
      {doisBotoes && <Link className={estiloTopo} to="/entrar">{t.entrar}</Link>}
      {!dentro && <BotaoLink className="max-[359px]:!px-4" to={doisBotoes ? '/cadastro' : '/entrar'}>{doisBotoes ? t.criarConta : t.entrar}</BotaoLink>}
    </nav>
  )
}

export function Chamada() {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  if (usuario && !usuario.demonstracao) return null
  const volta = jaTeveConta()
  return (
    <section className="m-3 rounded-secao bg-destaque px-5 py-[clamp(70px,11vw,160px)] text-center text-destaque-tinta transition-colors duration-500">
      <div className="rola">
        <h2 className="mx-auto mb-8 max-w-[11ch] text-chamada">{volta ? t.inicio.chamadaVolta : t.inicio.chamada}</h2>
        <BotaoLink className="!bg-white !text-destaque" to={volta ? '/entrar' : '/cadastro'}>{volta ? t.entrar : t.criarConta}</BotaoLink>
      </div>
    </section>
  )
}

export function Rodape() {
  const { t } = usePreferencias()
  return (
    <footer className="sticky top-[100vh] grid grid-cols-2 items-center gap-x-7 gap-y-1 px-[max(5vw,20px)] pt-6 pb-9 text-[15px] sm:flex sm:flex-wrap sm:gap-y-3">
      <Link className="py-2" to="/sobre">{t.sobre}</Link>
      <Link className="py-2" to="/privacidade">{t.privacidade.titulo}</Link>
      <Link className="py-2" to="/termos">{t.termos.titulo}</Link>
      <a className="py-2" href="mailto:contato@vicentebrenner.com">{t.contato}</a>
      <p className="col-span-2 py-2 text-suave max-sm:text-[13px] sm:ml-auto">© {ano} Music Makers. {t.direitos}</p>
    </footer>
  )
}
