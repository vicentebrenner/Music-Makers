import { CalendarClock, Gauge, Info, MapPin, Music2, Repeat, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, type Vaga } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { BotaoLink } from '../componentes/Botao'
import { Compartilhar, estiloPequeno } from '../componentes/Compartilhar'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { jaTeveConta, useSessao } from '../conta/contexto'
import { guardaVolta } from '../conta/volta'
import { iconeDo } from '../perfil/icones'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Combina } from './Combina'
import { prazoDa } from './prazo'

// Serve para o link que a banda compartilha, para a página do painel e para a janela
export function DetalheVaga({ vaga, onde = 'pagina' }: { vaga: Vaga; onde?: 'pagina' | 'painel' | 'janela' }) {
  const { t, idioma } = usePreferencias()
  const { banda } = vaga
  const daBanda = <><Foto foto={banda.foto} className="size-14" /><b className="min-w-0 text-xl leading-tight tracking-tight break-words">{banda.nome}</b></>
  const prazo = prazoDa(vaga, idioma)
  const naJanela = onde === 'janela'

  return (
    <article className={naJanela ? '[&_.bg-fundo:not(article_dialog,article_dialog_*)]:bg-aba' : `surge rounded-xl bg-aba p-6 ${onde === 'pagina' ? 'sm:p-10' : ''}`}>
      <div className="mb-6 flex items-center justify-between gap-3">
        {banda.endereco ? <Link className="flex min-w-0 items-center gap-3 hover:underline" to={`/b/${banda.endereco}`}>{daBanda}</Link> : <div className="flex min-w-0 items-center gap-3">{daBanda}</div>}
        {vaga.aberta && onde !== 'painel' && <Compartilhar className={`${estiloPequeno} max-sm:px-3.5 max-sm:[&>span]:sr-only ${naJanela ? 'bg-aba' : 'bg-fundo'}`} titulo={`${vaga.titulo} · ${banda.nome}`} caminho={`/v/${vaga.id}`} />}
      </div>
      {onde === 'pagina' && (
        <>
          <title>{`${vaga.titulo} | Music Makers`}</title>
          <h1 className="text-[clamp(2rem,5vw,3.5rem)] break-words">{vaga.titulo}</h1>
        </>
      )}
      {vaga.descricao && <p className={`${onde === 'pagina' ? 'mt-5' : ''} max-w-[65ch] text-wrap break-words whitespace-pre-line`}>{vaga.descricao}</p>}
      <div className="mt-7">
        <Informacoes
          className={onde === 'painel' ? '' : 'sm:grid-cols-2'}
          itens={[
            [iconeDo(vaga.instrumento), t.vagas.instrumento, noIdioma(vaga.instrumento, instrumentos, idioma)],
            [Gauge, t.perfil.nivel, vaga.nivel ? noIdioma(vaga.nivel, niveis, idioma) : t.vagas.qualquer],
            [Wallet, t.vagas.pagamento, vaga.pagamento && t.vagas.pagamentos[vaga.pagamento]],
            [Repeat, t.vagas.ensaios, vaga.ensaios],
            [MapPin, t.perfil.cidade, lugar(vaga)],
            [Music2, t.perfil.estilo, banda.generoMusical],
            [CalendarClock, t.vagas.prazo, prazo && `${t.vagas.ateDia} ${prazo}`],
            [Users, t.vagas.titulo, vaga.quantidade > 1 && `${vaga.quantidade} ${t.vagas.disponiveis}`],
          ]}
        />
      </div>
      {vaga.combina && <Combina dados={vaga.combina} />}
      {vaga.pendentes === null && <div className="mt-8 flex flex-wrap items-center gap-2"><Candidatar vaga={vaga} /></div>}
    </article>
  )
}

const largo = 'min-h-14 w-full justify-center text-lg'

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
        {candidatura.status === 'PENDENTE' && <button className={`${estiloLeve} bg-fundo`} onClick={() => setDesistindo(true)}>{t.vagas.desistir}</button>}
        {desistindo && (
          <Excluir nome={t.vagas.desistir} texto={t.vagas.desistirTexto} botao={t.vagas.desistir} caminho={`/candidaturas/${candidatura.id}`} aoFechar={() => setDesistindo(false)} />
        )}
      </>
    )
  }
  if (!usuario) {
    return <BotaoLink className={largo} to={jaTeveConta() ? '/entrar' : '/cadastro'} onClick={() => guardaVolta(`/v/${vaga.id}`)}>{t.vagas.candidatar}</BotaoLink>
  }
  // Sem instrumento no perfil não há o que comparar
  if (!vaga.combina) return <BotaoLink className={largo} to={usuario.pronto ? `/perfil?vaga=${vaga.id}` : '/comeco'} onClick={() => usuario.pronto || guardaVolta(`/v/${vaga.id}`)}>{t.vagas.completar}</BotaoLink>
  return (
    <>
      <button className={`${estiloBotao} ${largo}`} onClick={() => setAberto(true)}>{t.vagas.candidatar}</button>
      {aberto && (
        <Janela titulo={t.vagas.candidatar} aoFechar={() => setAberto(false)}>
          <Formulario
            botao={t.vagas.enviar}
            enviar={async ({ mensagem }) => {
              await api('POST', '/candidaturas', { vagaId: vaga.id, mensagem, mostraContato: true })
              await memoria.invalidateQueries()
              setAberto(false)
            }}
          >
            <Texto rotulo={t.vagas.mensagem} placeholder={t.vagas.dicaMensagem} name="mensagem" rows={5} maxLength={1000} />
            <p className="text-[15px] text-wrap text-suave">{t.vagas.oQueVai}</p>
            <p className="flex items-start gap-3 rounded-xl bg-aba p-4 text-[15px] text-wrap"><Info size={20} className="mt-0.5 shrink-0" /> {t.vagas.avisoContato}</p>
          </Formulario>
        </Janela>
      )}
    </>
  )
}
