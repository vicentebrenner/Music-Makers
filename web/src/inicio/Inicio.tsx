import './inicio.css'
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { BotaoLink } from '../componentes/Botao'
import { BotaoDemo } from '../conta/BotaoDemo'
import { Chamada, Rodape, Topo } from '../componentes/Moldura'
import { jaTeveConta, pareceLogado, useSessao } from '../conta/contexto'
import { esqueceVolta, veioDeConvite } from '../conta/volta'
import { usePreferencias } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'
import { Agenda } from './Agenda'
import { Cache } from './Cache'
import { Instrumentos } from './instrumentos/Instrumentos'
import { Mapa } from './Mapa'
import { Tocador } from './Tocador'

const cores = (n: number) => ({ background: `var(--s${n})`, color: `var(--i${n})` })

function Abertura() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const temConta = usuario ? !usuario.demonstracao : usuario === undefined && pareceLogado()
  const volta = jaTeveConta()
  return (
    <header className="pt-[clamp(14px,2vw,28px)] text-center">
      <h1 key={idioma} className="mx-auto max-w-[min(26ch,94vw)] text-capa">
        {t.inicio.titulo.split(' ').map((palavra, n) => (
          <span key={n}>
            <span className="palavra" style={{ '--n': n } as CSSProperties}>{palavra}</span>{' '}
          </span>
        ))}
      </h1>
      <p className="mx-auto mt-4 mb-5 max-w-[44ch] px-4 text-apoio text-suave">{t.inicio.texto}</p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {temConta ? (
          <BotaoLink to="/painel">{t.inicio.abrirApp}</BotaoLink>
        ) : (
          <>
            <BotaoLink to={volta ? '/entrar' : '/cadastro'}>{volta ? t.entrar : t.criarConta}</BotaoLink>
            <BotaoDemo />
          </>
        )}
      </div>
      <Instrumentos />
    </header>
  )
}

type SecaoProps = { nome: keyof Textos['inicio']['recursos']; cor: number; larga?: boolean; children: ReactNode }

function Secao({ nome, cor, larga, children }: SecaoProps) {
  const [titulo, texto] = usePreferencias().t.inicio.recursos[nome]
  return (
    <section
      className={`grid min-w-0 grid-cols-1 content-start gap-8 overflow-clip rounded-secao px-[max(3.5vw,16px)] py-[clamp(44px,5vw,84px)] transition-colors duration-500 ${larga ? 'lg:col-span-2 lg:grid-cols-2 lg:items-center lg:gap-14' : ''}`}
      style={cores(cor)}
    >
      <div className={`rola max-lg:text-center ${nome === 'agenda' ? 'lg:self-end' : ''}`}>
        <h2 className={larga ? 'text-titulo' : 'text-[clamp(1.875rem,2.2vw+1.4rem,3.5rem)]'}>{titulo}</h2>
        <p className="mt-4 max-w-[34ch] text-apoio max-lg:mx-auto">{texto}</p>
      </div>
      {children}
    </section>
  )
}

function Recursos() {
  const { t, tema, idioma } = usePreferencias()
  const lingua = idioma === 'en' ? 'en' : 'pt'
  return (
    <div id="app" className="m-3 grid gap-3 lg:grid-cols-2">
      <Secao nome="agenda" cor={1} larga><Agenda /></Secao>
      <Secao nome="caixa" cor={2}><Cache /></Secao>
      <Secao nome="repertorio" cor={3}><Tocador /></Secao>
      <Secao nome="vagas" cor={4} larga><Mapa /></Secao>
      <Secao nome="celular" cor={3} larga>
        <div className="palco -mb-[clamp(44px,5vw,84px)] h-[clamp(290px,44vw,520px)] grid-cols-[auto_auto] justify-center gap-[4%]" style={{ '--forma': 'var(--f1)', '--raio': '32%' } as CSSProperties}>
          {[`painel-${lingua}-${tema}`, `agenda-${lingua}-${tema}`].map((foto, i) => (
            <div key={i} className={`fone ${i ? 'mt-[14%]' : ''}`}>
              <div className="casco" />
              <img src={`/telas/${foto}.webp`} alt={t.inicio.fotos[i]} width={600} height={1200} loading="lazy" />
            </div>
          ))}
        </div>
      </Secao>
    </div>
  )
}

function ParaQuem() {
  const { t } = usePreferencias()
  const [perfil, setPerfil] = useState<'gestor' | 'musico'>('gestor')
  return (
    <section id="quem" className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(60px,9vw,130px)]">
      <h2 className="rola max-w-[16ch] text-titulo">{t.inicio.quem}</h2>
      <div className="my-8 inline-flex rounded-lg bg-aba p-1.5">
        {(['gestor', 'musico'] as const).map((opcao) => (
          <button
            key={opcao}
            className="min-h-12 rounded-lg px-5 font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
            aria-pressed={perfil === opcao}
            onClick={() => setPerfil(opcao)}
          >
            {t.inicio[opcao]}
          </button>
        ))}
      </div>
      <ol className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {t.inicio.passos[perfil].map(([titulo, texto], i) => (
          <li
            key={perfil + i}
            className="surge group grid"
            style={{ '--n': i } as CSSProperties}
          >
            {/* Só o desenho muda de forma: a área do mouse fica fixa, senão ele "sairia" pela borda */}
            <div className="flex min-h-48 flex-col rounded-xl p-5 transition-[border-radius] duration-400 group-hover:rounded-tl-[80px] group-hover:rounded-br-[80px] md:min-h-56 md:rounded-xl md:p-6" style={cores(i + 1)}>
              <span className="mb-auto text-5xl leading-none font-extrabold tracking-tighter opacity-40 md:text-6xl">{i + 1}</span>
              <b className="mt-6 mb-2 text-xl leading-tight tracking-tight md:text-2xl">{titulo}</b>
              {texto}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Inicio() {
  const { t } = usePreferencias()
  // Largou o convite e veio para cá: o próximo cadastro não é mais o de um convidado
  useEffect(() => {
    if (veioDeConvite()) esqueceVolta()
  }, [])
  return (
    <>
      <title>{`Music Makers | ${t.inicio.titulo}`}</title>
      <Topo />
      <main>
        <Abertura />
        <Recursos />
        <ParaQuem />
        <Chamada />
      </main>
      <Rodape />
    </>
  )
}
