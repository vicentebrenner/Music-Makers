import './inicio.css'
import { useState, type CSSProperties } from 'react'
import { Atalhos } from '../componentes/Atalhos'
import { BotaoLink } from '../componentes/Botao'
import { BotaoDemo } from '../conta/BotaoDemo'
import { Chamada, Rodape, Topo } from '../componentes/Moldura'
import { Inicial } from '../componentes/Inicial'
import { pareceLogado, useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Gaita } from './gaita/Gaita'
import { Telefone } from './Telas'

// Os três recursos com telefone. O primeiro ocupa a linha toda
const recursos = [
  { tela: 'agenda', raio: '32%', cor: 1 },
  { tela: 'caixa', raio: '50% 50% 12% 50%', cor: 2 },
  { tela: 'repertorio', raio: '50% 18%', cor: 3 },
] as const

const candidatos = [
  { nome: 'Lia Prado', cidade: 'São Leopoldo', nota: 100 },
  { nome: 'Teo Lima', cidade: 'Canoas', nota: 82 },
  { nome: 'Nina Reis', cidade: 'Novo Hamburgo', nota: 74 },
]

const cores = (n: number) => ({ background: `var(--s${n})`, color: `var(--i${n})` })

function Abertura() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const temConta = usuario ? !usuario.demonstracao : usuario === undefined && pareceLogado()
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
            <BotaoLink to="/cadastro">{t.criarContaGratis}</BotaoLink>
            <BotaoDemo />
          </>
        )}
      </div>
      <Gaita />
      <p className="px-4 pb-9 text-[15px] text-suave">{t.inicio.dica}</p>
    </header>
  )
}

function Recursos() {
  const { t } = usePreferencias()
  return (
    <main id="app" className="m-3 grid gap-3 md:grid-cols-2">
      {recursos.map(({ tela, raio, cor }, i) => {
        const [titulo, texto] = t.inicio.recursos[tela]
        return (
          <section
            key={tela}
            className={`grid items-center gap-10 overflow-clip rounded-secao px-[max(4vw,20px)] pt-[clamp(44px,5vw,84px)] text-center transition-colors duration-500 ${i === 0 ? 'md:col-span-2 md:grid-cols-2 md:gap-6 md:text-left' : ''}`}
            style={cores(cor)}
          >
            <div className={`rola ${i === 0 ? 'md:pb-[clamp(44px,5vw,84px)]' : ''}`}>
              <h2 className={i === 0 ? 'text-titulo' : 'text-[clamp(2.25rem,4.2vw,4rem)]'}>{titulo}</h2>
              <p className={`mx-auto mt-4 max-w-[32ch] text-apoio ${i === 0 ? 'md:mx-0' : ''}`}>{texto}</p>
            </div>
            <div className="palco h-[clamp(330px,40vw,500px)]" style={{ '--forma': `var(--f${cor})`, '--raio': raio } as CSSProperties}>
              <Telefone tela={tela} />
            </div>
          </section>
        )
      })}
      <Combinam />
    </main>
  )
}

function Combinam() {
  const { t } = usePreferencias()
  const [titulo, texto] = t.inicio.recursos.vagas
  return (
    <section className="grid items-center gap-10 overflow-clip rounded-secao px-[max(5vw,20px)] py-[clamp(48px,6vw,96px)] transition-colors duration-500 md:col-span-2 md:grid-cols-2" style={cores(4)}>
      <div className="rola max-md:text-center">
        <h2 className="text-titulo">{titulo}</h2>
        <p className="mt-4 max-w-[32ch] text-apoio max-md:mx-auto">{texto}</p>
      </div>
      <ul className="mx-auto grid w-full max-w-md gap-3" aria-hidden="true">
        <li className="rola rounded-3xl bg-destaque p-5 text-destaque-tinta">
          {t.telas.vagaAberta}
          <b className="block text-3xl leading-tight font-[850] tracking-tight">{t.telas.baterista}</b>
        </li>
        {candidatos.map(({ nome, cidade, nota }) => (
          <li key={nome} className="rola flex items-center gap-4 rounded-3xl bg-fundo p-4 text-tinta">
            <Inicial nome={nome} />
            <span className="min-w-0 flex-1">
              <b className="block truncate">{nome}</b>
              <span className="text-[15px] text-suave">{cidade}</span>
              <span className="mt-1.5 block h-2 rounded-full bg-aba"><i className="block h-full rounded-full bg-destaque" style={{ width: `${nota}%` }} /></span>
            </span>
            <b className="text-3xl font-[850] tracking-tight">{nota}%</b>
          </li>
        ))}
      </ul>
    </section>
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
            className="surge flex min-h-48 flex-col rounded-[28px] p-5 transition-[border-radius] duration-400 hover:rounded-tl-[80px] hover:rounded-br-[80px] md:min-h-56 md:rounded-[36px] md:p-6"
            style={{ ...cores(i + 1), '--n': i } as CSSProperties}
          >
            <span className="mb-auto text-5xl leading-none font-[850] tracking-tighter opacity-40 md:text-6xl">{i + 1}</span>
            <b className="mt-6 mb-2 text-xl leading-tight tracking-tight md:text-2xl">{titulo}</b>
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
        <Atalhos />
      </Topo>
      <Abertura />
      <Recursos />
      <ParaQuem />
      <Chamada />
      <Rodape />
    </>
  )
}
