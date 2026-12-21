import './inicio.css'
import { useState, type CSSProperties } from 'react'
import { BotaoLink } from '../componentes/Botao'
import { BotaoDemo } from '../conta/BotaoDemo'
import { Chamada, Rodape, Topo } from '../componentes/Moldura'
import { usePreferencias } from '../preferencias/contexto'
import { Gaita } from './gaita/Gaita'
import { Telefone } from './Telas'

const recursos = [
  { tela: 'agenda', raio: '32%' },
  { tela: 'caixa', raio: '50% 50% 12% 50%' },
  { tela: 'repertorio', raio: '50% 18%' },
  { tela: 'vagas', raio: '42% 58% 38% 62%' },
] as const

const cores = (n: number) => ({ background: `var(--s${n})`, color: `var(--i${n})` })

function Abertura() {
  const { t, idioma } = usePreferencias()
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
        <BotaoLink to="/cadastro">{t.criarContaGratis}</BotaoLink>
        <BotaoDemo />
      </div>
      <Gaita />
      <p className="px-4 pb-9 text-[15px] text-suave">{t.inicio.dica}</p>
    </header>
  )
}

function Recursos() {
  const { t } = usePreferencias()
  return (
    <main id="app">
      {recursos.map(({ tela, raio }, i) => {
        const [titulo, texto] = t.inicio.recursos[tela]
        return (
          <section
            key={tela}
            className="group m-3 grid items-center gap-16 overflow-clip rounded-secao px-[max(5vw,20px)] py-[clamp(48px,7vw,110px)] transition-colors duration-500 max-md:pb-20 max-md:text-center md:grid-cols-2 md:gap-6"
            style={cores(i + 1)}
          >
            <div className="rola">
              <h2 className="text-titulo">{titulo}</h2>
              <p className="mt-5 max-w-[32ch] text-apoio max-md:mx-auto">{texto}</p>
            </div>
            <div
              className="palco md:group-even:-order-1"
              style={{ '--forma': `var(--f${i + 1})`, '--raio': raio } as CSSProperties}
            >
              <Telefone tela={tela} />
            </div>
          </section>
        )
      })}
    </main>
  )
}

function ParaQuem() {
  const { t } = usePreferencias()
  const [perfil, setPerfil] = useState<'gestor' | 'musico'>('gestor')
  return (
    <section id="quem" className="mx-auto max-w-[1340px] px-[max(5vw,16px)] py-[clamp(60px,9vw,130px)]">
      <h2 className="rola max-w-[12ch] text-titulo">{t.inicio.quem}</h2>
      <div className="my-8 inline-flex rounded-full bg-aba p-1.5">
        {(['gestor', 'musico'] as const).map((opcao) => (
          <button
            key={opcao}
            className="min-h-12 rounded-full px-5 font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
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
            className="surge flex min-h-48 flex-col justify-end rounded-[28px] p-5 transition-[border-radius] duration-400 hover:rounded-tl-[80px] hover:rounded-br-[80px] md:min-h-56 md:rounded-[36px] md:p-6"
            style={{ ...cores(i + 1), '--n': i } as CSSProperties}
          >
            <b className="mb-2 text-xl leading-tight tracking-tight md:text-2xl">{titulo}</b>
            {texto}
          </li>
        ))}
      </ol>
    </section>
  )
}

export function Inicio() {
  const { t } = usePreferencias()
  return (
    <>
      <title>{`Music Makers | ${t.inicio.titulo}`}</title>
      <Topo>
        <a className="hidden py-2.5 font-semibold md:block" href="#app">{t.inicio.menuApp}</a>
        <a className="hidden py-2.5 font-semibold md:block" href="#quem">{t.inicio.menuQuem}</a>
      </Topo>
      <Abertura />
      <Recursos />
      <ParaQuem />
      <Chamada />
      <Rodape>
        <span className="text-suave">{t.inicio.exemplo}</span>
      </Rodape>
    </>
  )
}
