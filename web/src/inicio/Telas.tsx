import { useEffect, useState, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { useVisivel } from './useVisivel'

const abas = ['agenda', 'caixa', 'repertorio', 'vagas'] as const

type ItemProps = { titulo: string; detalhe: string; antes?: ReactNode; depois?: ReactNode }

const Item = ({ titulo, detalhe, antes, depois }: ItemProps) => (
  <div className="item">
    {antes}
    <div className="meio">
      <b>{titulo}</b>
      <small>{detalhe}</small>
    </div>
    {depois}
  </div>
)

function Agenda() {
  const { t, idioma } = usePreferencias()
  const data = (dia: number, hora: number, formato: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(idioma, formato).format(new Date(2027, 0, dia, Math.floor(hora), (hora % 1) * 60))
  const horario = { hour: 'numeric', minute: '2-digit' } as const
  const eventos = [
    { dia: 13, hora: 19.5, titulo: t.telas.ensaioGeral, lugar: t.telas.estudio },
    { dia: 20, hora: 20, titulo: t.telas.ensaioVozes, lugar: t.telas.casaLia },
    { dia: 23, hora: 22, titulo: t.telas.baile, lugar: t.telas.salao },
    { dia: 27, hora: 19.5, titulo: t.telas.ensaioGeral, lugar: t.telas.estudio },
  ]
  return (
    <>
      <p>Banda Aurora</p>
      <div className="cartaz">
        <p>{t.telas.proximoShow}</p>
        <strong>{data(16, 21, { day: 'numeric', month: 'long' })}</strong>
        <p>{data(16, 21, horario)}, {t.telas.noClube}</p>
      </div>
      {eventos.map(({ dia, hora, titulo, lugar }) => (
        <Item
          key={dia}
          titulo={titulo}
          detalhe={`${data(dia, hora, horario)}, ${lugar}`}
          antes={
            <div className="dia">
              {dia}
              <small>{data(dia, hora, { weekday: 'short' }).replace('.', '')}</small>
            </div>
          }
        />
      ))}
    </>
  )
}

const SALDO = 2310

function Caixa() {
  const { t, idioma } = usePreferencias()
  const [lugar, vendo] = useVisivel<HTMLDivElement>()
  const [saldo, setSaldo] = useState(SALDO)
  useEffect(() => {
    if (!vendo) return
    const comeco = performance.now()
    let quadro = requestAnimationFrame(function conta(agora) {
      const parte = Math.min(1, (agora - comeco) / 1400)
      setSaldo(Math.round(SALDO * (1 - (1 - parte) ** 3)))
      if (parte < 1) quadro = requestAnimationFrame(conta)
    })
    return () => cancelAnimationFrame(quadro)
  }, [vendo])
  const reais = new Intl.NumberFormat(idioma, { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
  const comSinal = new Intl.NumberFormat(idioma, { signDisplay: 'always' })
  const lancamentos = [
    { titulo: t.telas.cache, situacao: t.telas.recebido, valor: 3200 },
    { titulo: t.telas.som, situacao: t.telas.pago, valor: -480 },
    { titulo: t.telas.cordas, situacao: t.telas.pago, valor: -260 },
    { titulo: t.telas.transporte, situacao: t.telas.pago, valor: -150 },
  ]
  return (
    <>
      <p>{new Intl.DateTimeFormat(idioma, { month: 'long' }).format(new Date(2027, 0))}</p>
      <div ref={lugar} className="cartaz">
        <p>{t.telas.saldo}</p>
        <strong>{reais.format(saldo)}</strong>
        <div className="barras">
          {[35, 52, 44, 70, 58, 92].map((altura) => (
            <i key={altura} style={{ height: `${(altura * saldo) / SALDO}%` }} />
          ))}
        </div>
      </div>
      {lancamentos.map(({ titulo, situacao, valor }) => (
        <Item key={titulo} titulo={titulo} detalhe={situacao} depois={<span className="valor">{comSinal.format(valor)}</span>} />
      ))}
    </>
  )
}

function Repertorio() {
  const { autoral, cover, pronta, emEstudo, nova, totalMusicas } = usePreferencias().t.telas
  const [lugar, vendo] = useVisivel<HTMLDivElement>()
  // As músicas que faltam vão ficando prontas, uma por vez, e recomeçam
  const [ensaiadas, setEnsaiadas] = useState(0)
  useEffect(() => {
    if (!vendo) return
    const relogio = setInterval(() => setEnsaiadas((n) => (n + 1) % 5), 1300)
    return () => clearInterval(relogio)
  }, [vendo])
  const musicas = [
    ['Estrada de chão', autoral, pronta],
    ['Noite no galpão', autoral, emEstudo],
    ['Vento norte', autoral, pronta],
    ['Valsa da serra', cover, nova],
    ['Fim de tarde', autoral, pronta],
    ['Lua de abril', cover, emEstudo],
  ]
  const faltam = musicas.filter(([, , situacao]) => situacao !== pronta).map(([titulo]) => titulo)
  return (
    <>
      <p>{totalMusicas}</p>
      <div ref={lugar}>
        {musicas.map(([titulo, tipo, antes]) => {
          const situacao = faltam.indexOf(titulo) < ensaiadas ? pronta : antes
          return <Item key={titulo} titulo={titulo} detalhe={tipo} depois={<span key={situacao} className={`selo ${situacao === pronta ? 'pronta' : ''}`}>{situacao}</span>} />
        })}
      </div>
    </>
  )
}

const conteudos = { agenda: Agenda, caixa: Caixa, repertorio: Repertorio }

export function Telefone({ tela }: { tela: keyof typeof conteudos }) {
  const { t } = usePreferencias()
  const Conteudo = conteudos[tela]
  return (
    <div className="fone" aria-hidden="true">
      <div className="casco" />
      <div className="tela">
        <h3>{t.telas[tela]}</h3>
        <Conteudo />
        <div className="menu">
          {abas.map((aba) => (
            <span key={aba} className={aba === tela ? 'atual' : undefined}>
              {t.telas[aba]}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
