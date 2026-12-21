import type { ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const abas = ['agenda', 'caixa', 'repertorio', 'vagas'] as const
export type NomeTela = (typeof abas)[number]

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

const Selo = ({ children }: { children: ReactNode }) => <span className="selo">{children}</span>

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

function Caixa() {
  const { t, idioma } = usePreferencias()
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
      <div className="cartaz">
        <p>{t.telas.saldo}</p>
        <strong>{reais.format(2310)}</strong>
        <div className="barras">
          {[35, 52, 44, 70, 58, 92].map((altura) => (
            <i key={altura} style={{ height: `${altura}%` }} />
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
  const musicas = [
    ['Estrada de chão', autoral, pronta],
    ['Noite no galpão', autoral, emEstudo],
    ['Vento norte', autoral, pronta],
    ['Valsa da serra', cover, nova],
    ['Fim de tarde', autoral, pronta],
    ['Lua de abril', cover, emEstudo],
  ]
  return (
    <>
      <p>{totalMusicas}</p>
      {musicas.map(([titulo, tipo, situacao]) => (
        <Item key={titulo} titulo={titulo} detalhe={tipo} depois={<Selo>{situacao}</Selo>} />
      ))}
    </>
  )
}

function Vagas() {
  const { t } = usePreferencias()
  const candidatos = [
    ['Lia Prado', 'São Leopoldo', '100%'],
    ['Teo Lima', 'Canoas', '82%'],
    ['Nina Reis', 'Novo Hamburgo', '74%'],
    ['Davi Rosa', 'Esteio', '68%'],
  ]
  return (
    <>
      <p>{t.telas.quemCombina}</p>
      <div className="cartaz">
        <p>{t.telas.vagaAberta}</p>
        <strong>{t.telas.baterista}</strong>
        <p>São Leopoldo, RS</p>
      </div>
      {candidatos.map(([nome, cidade, nota]) => (
        <Item key={nome} titulo={nome} detalhe={cidade} antes={<div className="foto">{nome[0]}</div>} depois={<Selo>{nota}</Selo>} />
      ))}
    </>
  )
}

const conteudos = { agenda: Agenda, caixa: Caixa, repertorio: Repertorio, vagas: Vagas }

export function Telefone({ tela }: { tela: NomeTela }) {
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
