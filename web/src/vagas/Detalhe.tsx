import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { api, type Vaga } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { diaPorExtenso } from '../agenda/datas'
import { BotaoLink } from '../componentes/Botao'
import { Compartilhar } from '../componentes/Compartilhar'
import { estiloBotao } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { useSessao } from '../conta/contexto'
import { guardaVolta } from '../conta/volta'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Combina } from './Combina'

// Serve para a página do painel e para o link que a banda compartilha
export function DetalheVaga({ vaga, children }: { vaga: Vaga; children?: ReactNode }) {
  const { t, idioma } = usePreferencias()
  const { banda } = vaga
  const itens = [
    [t.vagas.instrumento, noIdioma(vaga.instrumento, instrumentos, idioma)],
    [t.perfil.nivel, vaga.nivel ? noIdioma(vaga.nivel, niveis, idioma) : t.vagas.qualquer],
    [t.perfil.cidade, lugar(vaga)],
    [t.perfil.estilo, banda.generoMusical],
    [t.vagas.quantas, vaga.quantidade > 1 && vaga.quantidade],
    [t.vagas.ateDia, vaga.dataLimite && diaPorExtenso(vaga.dataLimite, idioma)],
  ].filter(([, valor]) => valor)

  return (
    <article className="surge rounded-[32px] bg-aba p-6 sm:p-10">
      <title>{`${vaga.titulo} | Music Makers`}</title>
      <p className="font-semibold text-suave">{banda.endereco ? <Link className="underline" to={`/b/${banda.endereco}`}>{banda.nome}</Link> : banda.nome}</p>
      <h1 className="mt-2 text-[clamp(2.25rem,5.5vw,4rem)] break-words">{vaga.titulo}</h1>
      {vaga.combina && <Combina dados={vaga.combina} />}
      <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
        {itens.map(([nome, valor]) => (
          <div key={String(nome)}>
            <dt className="text-[15px] text-suave">{nome}</dt>
            <dd className="text-lg font-bold break-words">{valor}</dd>
          </div>
        ))}
      </dl>
      {vaga.descricao && <p className="mt-7 max-w-[65ch] text-wrap break-words whitespace-pre-line">{vaga.descricao}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-2">
        {vaga.pendentes === null && <Candidatar vaga={vaga} />}
        {children}
        {vaga.aberta && <Compartilhar className="bg-fundo" titulo={`${vaga.titulo} · ${banda.nome}`} caminho={`/v/${vaga.id}`} />}
      </div>
    </article>
  )
}

function Candidatar({ vaga }: { vaga: Vaga }) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const [aberto, setAberto] = useState(false)
  const [desistindo, setDesistindo] = useState(false)
  const { candidatura } = vaga

  if (candidatura) {
    return (
      <>
        <p className="mr-2 font-bold">{t.vagas.situacoesLongas[candidatura.status]}</p>
        {candidatura.status === 'PENDENTE' && <button className="min-h-11 px-2 font-semibold underline" onClick={() => setDesistindo(true)}>{t.vagas.desistir}</button>}
        {desistindo && (
          <Excluir nome={t.vagas.desistir} texto={t.vagas.desistirTexto} botao={t.vagas.desistir} caminho={`/candidaturas/${candidatura.id}`} aoFechar={() => setDesistindo(false)} />
        )}
      </>
    )
  }
  if (!usuario) {
    const guarda = () => guardaVolta(`/v/${vaga.id}`)
    return (
      <>
        <BotaoLink to="/cadastro" onClick={guarda}>{t.vagas.criarConta}</BotaoLink>
        <Link className="min-h-11 content-center px-2 font-semibold underline" to="/entrar" onClick={guarda}>{t.vagas.jaTenho}</Link>
      </>
    )
  }
  // Sem instrumento no perfil não há o que comparar
  if (!vaga.combina) return <BotaoLink to={usuario.pronto ? '/perfil' : '/comeco'}>{t.vagas.completar}</BotaoLink>
  return (
    <>
      <button className={estiloBotao} onClick={() => setAberto(true)}>{t.vagas.candidatar}</button>
      {aberto && (
        <Janela titulo={t.vagas.candidatar} aoFechar={() => setAberto(false)}>
          <Formulario
            botao={t.vagas.enviar}
            enviar={async ({ mensagem }) => {
              await api('POST', '/candidaturas', { vagaId: vaga.id, mensagem })
              await memoria.invalidateQueries()
              setAberto(false)
            }}
          >
            <Texto rotulo={t.vagas.mensagem} placeholder={t.vagas.dicaMensagem} name="mensagem" rows={5} maxLength={1000} />
            <p className="text-[15px] text-wrap text-suave">{t.vagas.oQueVai}</p>
          </Formulario>
        </Janela>
      )}
    </>
  )
}
