import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { diaPorExtenso, hora, nomeDoEvento } from '../agenda/datas'
import { api, type Convite, type Painel } from '../api/cliente'
import { estiloBotao } from '../componentes/estilos'
import { memoria, useBusca } from '../api/useBusca'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

type BlocoProps = { cor: number; titulo: string; valor: ReactNode; children?: ReactNode; largo?: boolean }

const Bloco = ({ cor, titulo, valor, children, largo }: BlocoProps) => (
  <section
    className={`surge flex min-h-36 flex-col justify-between gap-5 rounded-[28px] p-5 sm:min-h-44 sm:rounded-[32px] sm:p-6 transition-colors duration-500 ${largo ? 'col-span-2' : ''}`}
    style={{ background: `var(--s${cor})`, color: `var(--i${cor})`, '--n': cor } as CSSProperties}
  >
    <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{titulo}</h2>
    <div>
      <strong className="block text-[clamp(2rem,4.5vw,3.25rem)] leading-none font-[850] tracking-tight">{valor}</strong>
      {children && <p className="mt-2 text-wrap opacity-80">{children}</p>}
    </div>
  </section>
)

function Convites() {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const { dados } = useBusca<Convite[]>('/convites/pendentes')
  const responde = async (id: number, resposta: 'aceitar' | 'recusar') => {
    await api('PUT', `/convites/${id}/${resposta}`).catch(() => {})
    await Promise.all([memoria.invalidateQueries(), atualiza()])
  }
  return dados?.map(({ id, banda, usuarioGestor }) => (
    <section key={id} className="surge mb-3 flex flex-wrap items-center gap-4 rounded-[32px] bg-destaque p-6 text-destaque-tinta">
      <div className="min-w-52 flex-1">
        <h2 className="text-2xl">{banda.nome}</h2>
        <p className="mt-1">{usuarioGestor.nome} {t.painel.convidou}</p>
      </div>
      <button className="min-h-12 px-3 font-bold underline" onClick={() => responde(id, 'recusar')}>{t.painel.recusar}</button>
      <button className={`${estiloBotao} dark:bg-white dark:text-destaque`} onClick={() => responde(id, 'aceitar')}>{t.painel.aceitar}</button>
    </section>
  ))
}

export function Resumo() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { dados, falhou, recarrega } = useBusca<Painel>('/painel')
  const reais = (valor: number) => new Intl.NumberFormat(idioma, { style: 'currency', currency: 'BRL' }).format(valor)
  const [hoje] = useState(() => new Date())
  const mes = new Intl.DateTimeFormat(idioma, { month: 'long' }).format(hoje)
  const { banda, proximo, caixa, repertorio, membros, vagasAbertas, candidaturas } = dados ?? {}

  return (
    <>
      <title>{`${t.painel.inicio} | Music Makers`}</title>
      <h1 className="text-[clamp(2.5rem,6vw,4.5rem)]">{t.painel.oi} {usuario?.nome.split(' ')[0]}!</h1>
      <p className="mt-3 mb-8 min-h-6 text-suave">
        {banda && [banda.nome, banda.generoMusical, [banda.cidade, banda.estado].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}
        {dados && !banda && t.painel.semBanda}
      </p>
      {falhou && (
        <p role="alert" className="mb-3 rounded-2xl bg-erro px-4 py-3 text-erro-tinta">
          {t.formulario.semConexao} <button className="font-bold underline" onClick={() => recarrega()}>{t.painel.tentar}</button>
        </p>
      )}
      <Convites />
      {dados && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {proximo && (
            <Link to="/agenda" className="surge col-span-full flex flex-wrap items-end justify-between gap-x-6 gap-y-3 rounded-[28px] bg-destaque p-5 text-destaque-tinta sm:rounded-[32px] sm:p-6">
              <div>
                <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{t.painel.proximo}</h2>
                <strong className="mt-3 block text-[clamp(1.75rem,4vw,2.75rem)] leading-none font-[850] tracking-tight">{nomeDoEvento(proximo, t)}</strong>
                <p className="mt-2">
                  {diaPorExtenso(proximo.inicio, idioma)}, {hora(proximo.inicio, idioma)}
                  {proximo.local && ` · ${proximo.local}`}
                </p>
              </div>
              <b>{proximo.minhaResposta ? t.agenda.respostas[proximo.minhaResposta] : t.agenda.responda}</b>
            </Link>
          )}
          {caixa && (
            <Bloco cor={2} largo titulo={`${t.painel.saldo} ${mes}`} valor={reais(caixa.entradas - caixa.saidas)}>
              {t.painel.entrou} {reais(caixa.entradas)}, {t.painel.saiu} {reais(caixa.saidas)}
              {caixa.pendentes > 0 && `. ${t.painel.pendentes}: ${caixa.pendentes}`}
            </Bloco>
          )}
          {repertorio && (
            <Bloco cor={3} largo titulo={t.painel.prontas} valor={`${repertorio.prontas} / ${repertorio.novas + repertorio.emEstudo + repertorio.prontas}`}>
              {t.painel.emEstudo}: {repertorio.emEstudo}. {t.painel.novas}: {repertorio.novas}
            </Bloco>
          )}
          {membros != null && <Bloco cor={1} titulo={t.painel.membros} valor={membros} />}
          {vagasAbertas != null && <Bloco cor={4} titulo={t.painel.vagas} valor={vagasAbertas} />}
          {candidaturas != null && (
            <Bloco cor={1} largo titulo={banda ? t.painel.candidatos : t.painel.minhasCandidaturas} valor={candidaturas} />
          )}
          {banda && !proximo && !caixa && !repertorio && membros == null && <p className="col-span-full text-suave">{t.painel.nadaLiberado}</p>}
        </div>
      )}
    </>
  )
}
