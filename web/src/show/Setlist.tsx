import { Clock, Copy, ExternalLink, FileText, ListMusic, Maximize, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { api, ErroApi, type DadosSetlist, type Musica } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { diaPorExtenso } from '../agenda/datas'
import { Arquivos } from '../componentes/Arquivos'
import { Erro } from '../componentes/Aviso'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Compartilhar, estiloPequeno } from '../componentes/Compartilhar'
import { estiloBotao, estiloCaixinha, estiloCampo, estiloLeve } from '../componentes/estilos'
import { Etiqueta } from '../componentes/Etiqueta'
import { Janela } from '../componentes/Janela'
import { Ordenavel } from '../componentes/Ordenavel'
import { usePreferencias } from '../preferencias/contexto'
import { detalhes, semAcento } from '../repertorio/tempo'
import { CopiaSetlist } from './CopiaSetlist'
import { Palco } from './Palco'

// No dia do show, o destaque é o modo palco
const destaque = `${estiloBotao} justify-center !px-3`
const comum = `${estiloLeve} min-h-12 bg-fundo !px-3`

export function Setlist({ eventoId, bandaId, eHoje, inicio, nome }: { eventoId: number; bandaId: number; eHoje: boolean; inicio: string; nome: string }) {
  const { t, idioma } = usePreferencias()
  const caminho = `/eventos/${eventoId}/setlist`
  const { dados, recarrega } = useBusca<DadosSetlist>(caminho)
  const [escolhendo, setEscolhendo] = useState(false)
  const [aberta, setAberta] = useState<Musica>()
  const [erro, setErro] = useState('')
  const [copiando, setCopiando] = useState(false)
  // A última música tirada ou a lista trocada, com a de antes, para desfazer
  const [tirada, setTirada] = useState<{ texto: string; antes: Musica[] }>()
  // No endereço, para o botão de voltar do celular sair do palco
  const [parametros, setParametros] = useSearchParams()
  const { key } = useLocation()
  const navega = useNavigate()
  const saiDoPalco = () => (key === 'default' ? setParametros({}, { replace: true }) : navega(-1))
  const fila = useRef(Promise.resolve())
  if (!dados) return null
  const { musicas, podeEditar } = dados
  const total = musicas.reduce((soma, m) => soma + (m.duracao ?? 0), 0)
  const semTempo = musicas.filter((m) => !m.duracao).length

  // A tela muda na hora e os envios saem em ordem, para o último valer
  const muda = (novas: Musica[]) => {
    setErro('')
    setTirada(undefined)
    memoria.setQueryData([caminho], { ...dados, musicas: novas })
    fila.current = fila.current
      .then(() => api('PUT', caminho, { musicas: novas.map((m) => m.id), antes: musicas.map((m) => m.id) }))
      .catch((e) => {
        setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
        setTirada(undefined)
        void recarrega()
      })
  }

  const tira = (m: Musica) => {
    muda(musicas.filter((outra) => outra.id !== m.id))
    setTirada({ texto: `${m.nome} ${t.show.saiu}`, antes: musicas })
  }

  return (
    <section className="min-w-0 rounded-[32px] bg-aba p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="mr-auto text-3xl">{t.show.setlist}</h2>
        {musicas.length > 0 && <Etiqueta Icone={ListMusic}>{musicas.length} {musicas.length === 1 ? t.show.musica : t.show.musicas}</Etiqueta>}
        {total > 0 && <Etiqueta Icone={Clock}>{Math.round(total / 60)} min{semTempo > 0 && ` (${semTempo} ${t.show.semTempo})`}</Etiqueta>}
      </div>
      <div className="mb-4 grid auto-cols-fr grid-flow-col gap-2 empty:hidden max-[359px]:grid-flow-row max-[429px]:[&_svg]:hidden">
        {musicas.length > 0 && <button className={eHoje || !podeEditar ? destaque : comum} onClick={() => setParametros({ palco: '1' })}><Maximize size={18} /> {t.show.palco}</button>}
        {podeEditar && <button className={eHoje && musicas.length > 0 ? comum : destaque} onClick={() => setEscolhendo(true)}><Plus size={20} /> {t.show.escolher}</button>}
      </div>
      <div className="mb-4 flex flex-wrap gap-2 empty:hidden">
        {podeEditar && <button className={`${estiloPequeno} bg-fundo`} onClick={() => setCopiando(true)}><Copy size={17} /> {t.show.copiar}</button>}
        {musicas.length > 0 && <Compartilhar className={`${estiloPequeno} bg-fundo`} titulo={nome} nome={t.show.mandar} texto={[`${nome}, ${diaPorExtenso(inicio, idioma).toLowerCase()}`, '', ...musicas.map((m, i) => [`${i + 1}. ${m.nome}`, detalhes(m)].filter(Boolean).join(' · '))].join('\n')} />}
      </div>
      <Erro texto={erro} />
      {tirada && !erro && (
        <div role="status" className="mb-3 flex items-center gap-3 rounded-3xl bg-fundo py-2 pr-2 pl-5">
          <span className="min-w-0 flex-1 break-words">{tirada.texto}</span>
          <button className={`${estiloLeve} bg-aba`} onClick={() => muda(tirada.antes)}>{t.show.desfazer}</button>
        </div>
      )}
      {musicas.length === 0 && <p className="text-suave">{t.show.setlistVazio}</p>}
      <Ordenavel itens={musicas} aoOrdenar={podeEditar ? muda : undefined} rotulo={(m) => `${t.show.mover} ${m.nome}`}>
        {(m, i) => (
          <>
            <span className="w-7 shrink-0 text-center font-[850] text-suave tabular-nums">{i + 1}</span>
            <button className="grid h-full min-w-0 flex-1 grid-cols-1 content-center px-2 text-left" onClick={() => setAberta(m)}>
              <b className="line-clamp-2 leading-tight break-words">{m.nome}</b>
              <span className="truncate text-[15px] text-suave max-[359px]:text-xs">{detalhes(m) || m.origem}</span>
            </button>
            {m.arquivos && m.arquivos.length > 0 && <FileText size={18} className="shrink-0 text-suave" aria-label={t.show.temArquivo} />}
            {podeEditar && (
              <BotaoIcone nome={t.show.tirar} alvo={m.nome} Icone={X} aoClicar={() => tira(m)} />
            )}
          </>
        )}
      </Ordenavel>
      {musicas.length > 0 && parametros.has('palco') && <Palco musicas={musicas} inicio={inicio} aoFechar={saiDoPalco} />}
      {escolhendo && <EscolheMusicas bandaId={bandaId} musicas={musicas} aoMudar={muda} aoFechar={() => setEscolhendo(false)} />}
      {copiando && (
        <CopiaSetlist
          eventoId={eventoId}
          bandaId={bandaId}
          aoCopiar={(novas) => {
            muda(novas)
            if (musicas.length > 0) setTirada({ texto: t.show.trocado, antes: musicas })
            setCopiando(false)
          }}
          aoFechar={() => setCopiando(false)}
        />
      )}
      {aberta && (
        <Janela titulo={aberta.nome} aoFechar={() => setAberta(undefined)}>
          <div className="grid gap-4">
            <p>{[aberta.origem, detalhes(aberta)].filter(Boolean).join(' · ')}</p>
            {aberta.link && (
              <a className="inline-flex min-h-11 items-center gap-2 font-bold underline" href={aberta.link} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={18} /> {t.repertorio.ouvir}
              </a>
            )}
            {aberta.arquivos ? (
              aberta.arquivos.length > 0 ? <div className="rounded-3xl bg-aba p-3"><Arquivos arquivos={aberta.arquivos} /></div> : <p className="text-suave">{t.show.semArquivo}</p>
            ) : (
              <p className="text-suave">{t.show.pecaAcesso}</p>
            )}
          </div>
        </Janela>
      )}
    </section>
  )
}

type EscolheProps = { bandaId: number; musicas: Musica[]; aoMudar: (musicas: Musica[]) => void; aoFechar: () => void }

function EscolheMusicas({ bandaId, musicas, aoMudar, aoFechar }: EscolheProps) {
  const { t } = usePreferencias()
  const [busca, setBusca] = useState('')
  const { dados } = useBusca<Musica[]>(`/musicas/banda/${bandaId}`)
  const lista = dados?.filter((m) => semAcento(`${m.nome} ${m.origem ?? ''}`).includes(semAcento(busca)))
  return (
    <Janela titulo={t.show.escolher} aoFechar={aoFechar}>
      <input type="search" aria-label={t.repertorio.buscar} placeholder={t.repertorio.buscar} className={estiloCampo} value={busca} onChange={(e) => setBusca(e.target.value)} />
      <ul className="mt-3 grid grid-cols-1">
        {lista?.map((m) => {
          const dentro = musicas.some((outra) => outra.id === m.id)
          return (
            <li key={m.id}>
              <label className="flex min-h-14 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className={estiloCaixinha}
                  checked={dentro}
                  onChange={() => aoMudar(dentro ? musicas.filter((outra) => outra.id !== m.id) : [...musicas, m])}
                />
                <span className="min-w-0 flex-1 py-1.5 leading-snug"><b className="block break-words">{m.nome}</b><span className="block truncate text-[15px] text-suave">{m.origem}</span></span>
                <span className="shrink-0 text-[15px] text-suave">{t.repertorio.situacoes[m.status]}</span>
              </label>
            </li>
          )
        })}
      </ul>
      {dados?.length === 0 && <p className="text-suave">{t.repertorio.vazio}</p>}
      <button className={`${estiloBotao} mt-4 w-full justify-center`} onClick={aoFechar}>{t.show.pronto}</button>
    </Janela>
  )
}
