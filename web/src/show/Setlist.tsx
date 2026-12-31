import { Check, Clock, Copy, EllipsisVertical, FileDown, FileText, ListMusic, Maximize, Plus, Repeat, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { api, ErroApi, tenta, type DadosSetlist, type Evento, type Musica } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { diaPorExtenso, diaDe, hora, horario, nomeDoEvento } from '../agenda/datas'
import { useBanda } from '../banda/contexto'
import { Menu, type AcaoDoItem } from '../componentes/Acoes'
import { Carregando } from '../componentes/Carregando'
import { Erro } from '../componentes/Aviso'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { estiloBotao, estiloCaixinha, estiloCampo, estiloLeve } from '../componentes/estilos'
import { Etiqueta } from '../componentes/Etiqueta'
import { Janela } from '../componentes/Janela'
import { Ordenavel } from '../componentes/Ordenavel'
import { useCompartilha } from '../componentes/useCompartilha'
import { usePreferencias } from '../preferencias/contexto'
import { corDoPapel } from '../preferencias/useCor'
import { Ficha } from '../repertorio/Ficha'
import { detalhes, semAcento } from '../repertorio/tempo'
import { CopiaSetlist } from './CopiaSetlist'
import { entrega } from './entrega'
import { Palco } from './Palco'

// No dia do show, o destaque é o modo palco
const destaque = `${estiloBotao} justify-center !px-3`
const comum = `${estiloLeve} min-h-12 bg-fundo !px-3`

export function Setlist({ evento, eHoje }: { evento: Evento; eHoje: boolean }) {
  const { t, idioma } = usePreferencias()
  const { bandas } = useBanda()
  const { id: eventoId, bandaId, inicio } = evento
  const nome = nomeDoEvento(evento, t)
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
  const lista = dados?.musicas.map((m) => [m.nome, detalhes(m)].filter(Boolean).join(' · ')) ?? []
  const { itens: jeitos, copiado } = useCompartilha({ titulo: nome, texto: [`${nome}, ${diaPorExtenso(inicio, idioma).toLowerCase()}`, '', ...lista.map((m, i) => `${i + 1}. ${m}`)].join('\n') })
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

  const tira = (m: Musica, posicao: number) => {
    muda(musicas.filter((_, i) => i !== posicao))
    setTirada({ texto: `${m.nome} ${t.show.saiu}`, antes: musicas })
  }

  // Para levar impresso: a ordem, com letra grande, e os horários do dia
  const emPdf = async () => {
    const { banda } = bandas.find((b) => b.banda.id === bandaId)!
    const { fazPdf } = await import('./pdf')
    const bytes = await fazPdf({
      banda: { nome: banda.nome, detalhe: diaPorExtenso(inicio, idioma), contato: '', foto: banda.foto },
      cor: corDoPapel(banda.cor),
      tipo: t.show.setlist,
      canto: [`${musicas.length} ${musicas.length === 1 ? t.show.musica : t.show.musicas}`, ...(total > 0 ? [`${Math.round(total / 60)} min`] : [])],
      titulo: nome,
      linhas: ([
        [t.agenda.chegada, evento.chegada && horario(evento.chegada, idioma)],
        [t.agenda.passagem, evento.passagem && horario(evento.passagem, idioma)],
        [t.agenda.comeca, hora(inicio, idioma)],
        [t.proposta.local, evento.local],
      ] as [string, string | null][]).filter((l): l is [string, string] => Boolean(l[1])),
      textos: [[t.show.setlist, lista.join('\n')]],
      letra: 15,
      pagina: t.proposta.pagina,
    })
    await entrega(new File([bytes as BlobPart], `${t.show.setlist} - ${nome} - ${diaDe(inicio)}.pdf`.replace(/[\\/:*?"<>|]/g, ''), { type: 'application/pdf' }))
  }
  const mais: AcaoDoItem[] = [
    ...(musicas.length > 0 ? [...jeitos, [t.show.emPdf, FileDown, () => void tenta(emPdf())] as AcaoDoItem] : []),
    ...(podeEditar ? [[t.show.copiar, Copy, () => setCopiando(true)] as AcaoDoItem] : []),
  ]

  return (
    <section className="min-w-0 rounded-xl bg-aba p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="mr-auto text-3xl">{t.show.setlist}</h2>
        {musicas.length > 0 && <Etiqueta Icone={ListMusic}>{musicas.length} {musicas.length === 1 ? t.show.musica : t.show.musicas}</Etiqueta>}
        {total > 0 && <Etiqueta Icone={Clock}>{Math.round(total / 60)} min{semTempo > 0 && ` (${semTempo} ${t.show.semTempo})`}</Etiqueta>}
      </div>
      <div className="mb-4 flex flex-wrap gap-2 empty:hidden *:flex-auto">
        {musicas.length > 0 && <button className={eHoje || !podeEditar ? destaque : comum} onClick={() => setParametros({ palco: '1' })}><Maximize size={18} /> {t.show.palco}</button>}
        {podeEditar && <button className={eHoje && musicas.length > 0 ? comum : destaque} onClick={() => setEscolhendo(true)}><Plus size={20} /> {t.show.escolher}</button>}
        {mais.length > 0 && <Menu alvo={t.show.mais} itens={mais} className={`${comum} !flex-none`} conteudo={<>{copiado ? <Check size={18} /> : <EllipsisVertical size={18} />} <span aria-live="polite">{copiado || t.show.mais}</span></>} />}
      </div>
      <Erro texto={erro} />
      {tirada && !erro && (
        <div role="status" className="mb-3 flex items-center gap-3 rounded-xl bg-fundo py-2 pr-2 pl-5">
          <span className="min-w-0 flex-1 break-words">{tirada.texto}</span>
          <button className={`${estiloLeve} bg-aba`} onClick={() => muda(tirada.antes)}>{t.show.desfazer}</button>
        </div>
      )}
      {musicas.length === 0 && <p className="text-suave">{t.show.setlistVazio}</p>}
      <Ordenavel itens={musicas} aoOrdenar={podeEditar ? muda : undefined} rotulo={(m) => `${t.show.mover} ${m.nome}`}>
        {(m, i) => (
          <>
            <span className="w-7 shrink-0 text-center font-extrabold text-suave tabular-nums">{i + 1}</span>
            <button className="grid h-full min-w-0 flex-1 grid-cols-1 content-center px-2 text-left" onClick={() => setAberta(m)}>
              <b className="line-clamp-2 leading-tight break-words">{m.nome}</b>
              <span className="truncate text-[15px] text-suave max-[359px]:text-xs">{detalhes(m) || m.origem}</span>
            </button>
            {m.arquivos && m.arquivos.length > 0 && <FileText size={18} className="shrink-0 text-suave" aria-label={t.show.temArquivo} />}
            {podeEditar && (
              <BotaoIcone nome={t.show.tirar} alvo={m.nome} Icone={X} aoClicar={() => tira(m, i)} />
            )}
          </>
        )}
      </Ordenavel>
      {musicas.length > 0 && parametros.has('palco') && <Palco musicas={musicas} inicio={inicio} fim={evento.fim} aoFechar={saiDoPalco} />}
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
      {aberta && <Ficha musica={aberta} aoFechar={() => setAberta(undefined)} />}
    </section>
  )
}

type EscolheProps = { bandaId: number; musicas: Musica[]; aoMudar: (musicas: Musica[]) => void; aoFechar: () => void }

function EscolheMusicas({ bandaId, musicas, aoMudar, aoFechar }: EscolheProps) {
  const { t } = usePreferencias()
  const [busca, setBusca] = useState('')
  const { dados, falhou } = useBusca<Musica[]>(`/musicas/banda/${bandaId}`)
  const lista = dados?.filter((m) => semAcento(`${m.nome} ${m.origem ?? ''}`).includes(semAcento(busca)))
  return (
    <Janela titulo={t.show.escolher} aoFechar={aoFechar}>
      <input type="search" aria-label={t.repertorio.buscar} placeholder={t.repertorio.buscar} className={estiloCampo} value={busca} onChange={(e) => setBusca(e.target.value)} />
      <ul className="mt-3 grid grid-cols-1">
        {lista?.map((m) => {
          const vezes = musicas.filter((outra) => outra.id === m.id).length
          const dentro = vezes > 0
          return (
            <li key={m.id} className="flex items-center gap-2">
              <label className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className={estiloCaixinha}
                  checked={dentro}
                  onChange={() => aoMudar(dentro ? musicas.filter((outra) => outra.id !== m.id) : [...musicas, m])}
                />
                <span className="min-w-0 flex-1 py-1.5 leading-snug"><b className="block break-words">{m.nome}</b><span className="block truncate text-[15px] text-suave">{m.origem}</span></span>
                {!dentro && <span className="shrink-0 text-[15px] text-suave">{t.repertorio.situacoes[m.status]}</span>}
                {vezes > 1 && <b className="shrink-0 tabular-nums">{vezes}x</b>}
              </label>
              {dentro && <button type="button" className={`${estiloLeve} shrink-0 bg-aba !px-3`} aria-label={`${t.show.repetir}: ${m.nome}`} onClick={() => aoMudar([...musicas, m])}><Repeat size={17} /> {t.show.repetir}</button>}
            </li>
          )
        })}
      </ul>
      {!dados && !falhou && <Carregando quantos={7} className="*:!h-14" />}
      <Erro texto={falhou && !dados ? t.formulario.semConexao : ''} />
      {dados?.length === 0 && <p className="text-suave">{t.repertorio.vazio}</p>}
      <button className={`${estiloBotao} mt-4 w-full justify-center`} onClick={aoFechar}>{t.show.pronto}</button>
    </Janela>
  )
}
