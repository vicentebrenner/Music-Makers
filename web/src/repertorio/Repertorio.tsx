import { ChevronDown, ExternalLink, FileText, Music, Pencil, Plus, Trash2 } from 'lucide-react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { enviaDaMusica } from '../api/arquivos'
import { api, tenta, ErroApi, type Musica, type MusicaAchada, type StatusMusica } from '../api/cliente'
import { buscaSeMudou, memoria, useBusca } from '../api/useBusca'
import { useNovo } from '../api/useNovo'
import { useBanda } from '../banda/contexto'
import { CampoArquivo } from '../componentes/Arquivos'
import { Menu, type AcaoDoItem } from '../componentes/Acoes'
import { CampoSugestao } from '../componentes/CampoSugestao'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloCampo } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Lista } from '../componentes/Lista'
import { duracao, inteiro } from '../componentes/mascaras'
import { Opcoes } from '../componentes/Opcoes'
import { Palco, palcoBaixo } from '../componentes/Palco'
import { Player } from '../componentes/Player'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { Capa } from './Capa'
import { Ficha } from './Ficha'
import { detalhes, leTempo, semAcento, tempo } from './tempo'

const situacoes: StatusMusica[] = ['NOVA', 'EM_ESTUDO', 'PRONTA']
// Letra digitada ou um arquivo de letra ou cifra
const temLetra = (m: Musica) => Boolean(m.letra) || m.arquivos?.some((a) => a.tipo === 'LETRA' || a.tipo === 'CIFRA') === true
type Ordem = 'nome' | 'artista' | 'situacao' | 'duracao'
// Sem artista ou sem duração, a música vai para o fim
const compara: Record<Ordem, (a: Musica, b: Musica) => number> = {
  nome: () => 0,
  artista: (a, b) => Number(!a.origem) - Number(!b.origem) || (a.origem ?? '').localeCompare(b.origem ?? ''),
  situacao: (a, b) => situacoes.indexOf(a.status) - situacoes.indexOf(b.status),
  duracao: (a, b) => (a.duracao ?? Infinity) - (b.duracao ?? Infinity) || 0,
}

export function Repertorio() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  const { dados, falhou, recarrega } = useBusca<Musica[]>(banda ? `/musicas/banda/${banda.banda.id}` : null)
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<StatusMusica | 'TODAS' | 'SEM_LETRA'>('TODAS')
  const [editando, setEditando] = useState<Musica | 'nova'>()
  const [excluindo, setExcluindo] = useState<Musica>()
  const [aberta, setAberta] = useState<number>()
  const [ordem, setOrdem] = useState<Ordem>('nome')
  const [novo, fechaNovo] = useNovo()
  const lista = dados
    ?.filter((m) => (situacao === 'TODAS' || (situacao === 'SEM_LETRA' ? !temLetra(m) : m.status === situacao)) && semAcento(`${m.nome} ${m.origem ?? ''}`).includes(semAcento(busca)))
    .sort((a, b) => compara[ordem](a, b) || a.nome.localeCompare(b.nome))
  const daFicha = dados?.find((m) => m.id === aberta)
  const nova = <button className={estiloBotao} onClick={() => setEditando('nova')}><Plus size={20} /> {t.repertorio.nova}</button>

  return (
    <>
      <Titulo texto={t.repertorio.titulo}>
        {nova}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      {dados && dados.length > 0 && <Andamento musicas={dados} />}
      {dados && dados.length > 0 && (
        <div className="mb-5 grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_15rem_12rem]">
          <input type="search" aria-label={t.repertorio.buscar} placeholder={t.repertorio.buscar} className={`${estiloCampo} max-lg:col-span-full`} value={busca} onChange={(e) => setBusca(e.target.value)} />
          <Opcoes
            rotulo={t.repertorio.situacao}
            valor={situacao}
            aoMudar={(outra) => setSituacao(outra as typeof situacao)}
            itens={[{ valor: 'TODAS', nome: t.repertorio.todas }, ...situacoes.map((s) => ({ valor: s, nome: t.repertorio.situacoes[s] })), { valor: 'SEM_LETRA', nome: t.repertorio.filtroSemLetra, separa: true }]}
          />
          <Opcoes rotulo={t.repertorio.ordenar} valor={ordem} aoMudar={(nova) => setOrdem(nova as Ordem)} itens={Object.entries(t.repertorio.ordens).map(([valor, nome]) => ({ valor, nome }))} />
        </div>
      )}
      {!dados && !falhou && <Carregando />}
      {lista && lista.length > 0 && (
        <div className="@container">
          <div aria-hidden="true" className={`${colunas} mb-1.5 text-[13px] font-semibold text-suave @max-3xl:hidden`}>
            <span className="col-start-3">{t.repertorio.tom}</span><span>{t.repertorio.batida}</span><span>{t.repertorio.duracao}</span>
          </div>
          <ul className="rounded-xl bg-aba">
            {lista.map((musica) => (
              <Linha key={musica.id} musica={musica} aoAbrir={() => setAberta(musica.id)} aoEditar={() => setEditando(musica)} aoExcluir={() => setExcluindo(musica)} />
            ))}
          </ul>
        </div>
      )}
      {lista?.length === 0 && <Vazio Icone={Music} texto={dados?.length ? t.repertorio.nada : t.repertorio.vazio}>{!dados?.length && nova}</Vazio>}
      {daFicha && <Ficha musica={daFicha} aoEditar={() => setEditando(daFicha)} aoFechar={() => setAberta(undefined)} />}
      {(editando || novo) && banda && (
        <FormularioMusica
          bandaId={banda.banda.id}
          musica={editando === 'nova' ? undefined : editando}
          aoFechar={() => {
            setEditando(undefined)
            if (novo) fechaNovo()
          }}
        />
      )}
      {excluindo && (
        <Excluir nome={t.repertorio.excluir} texto={`${excluindo.nome}. ${t.repertorio.excluirTexto}`} caminho={`/musicas/${excluindo.id}`} aoFechar={() => setExcluindo(undefined)} />
      )}
    </>
  )
}

const cores: Record<StatusMusica, string> = { NOVA: 'bg-fundo', EM_ESTUDO: 'bg-(--t-selo) text-(--t-selo-tinta)', PRONTA: 'bg-entrada text-fundo' }
const bolinhas: Record<StatusMusica, string> = { NOVA: 'bg-suave', EM_ESTUDO: 'bg-marca', PRONTA: 'bg-entrada' }

// Pela largura da lista, e não da tela: no iPad deitado o menu lateral toma o espaço das colunas
const colunas = 'grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-4 px-3 @3xl:grid-cols-[3rem_minmax(0,1fr)_3.5rem_4rem_4rem_1.25rem_12rem_6.5rem] @3xl:px-4'

// O nome abre a música. O resto das ações fica no menu do fim
function Linha({ musica, aoAbrir, aoEditar, aoExcluir }: { musica: Musica; aoAbrir: () => void; aoEditar: () => void; aoExcluir: () => void }) {
  const { t } = usePreferencias()
  const audio = musica.arquivos?.find((a) => a.tipo === 'AUDIO')
  const { link } = musica
  const letra = temLetra(musica) && <FileText size={17} role="img" aria-label={t.repertorio.temLetra} className="shrink-0 text-suave" />
  return (
    <li className={`surge relative border-t border-linha py-2.5 transition-colors first:border-0 hover:bg-tinta/4 ${colunas}`}>
      <Capa capa={musica.capa} nome={musica.nome} className="size-12" />
      <div className="min-w-0">
        <h2 className="text-base !leading-snug !tracking-normal"><button className="text-left wrap-anywhere after:absolute after:inset-0" onClick={aoAbrir}>{musica.nome}</button></h2>
        {musica.origem && <p className="text-[15px] break-words text-suave">{musica.origem}</p>}
      </div>
      <span className="font-semibold @max-3xl:hidden">{musica.tom}</span>
      <span className="text-suave tabular-nums @max-3xl:hidden">{musica.bpm}</span>
      <span className="text-suave tabular-nums @max-3xl:hidden">{musica.duracao && tempo(musica.duracao)}</span>
      <span className="@max-3xl:hidden">{letra}</span>
      {/* Na lista estreita, os detalhes e a situação dividem a linha */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 @max-3xl:col-span-full @max-3xl:row-start-2 @max-3xl:mt-1">
        <p className="flex items-center gap-2 text-[15px] text-suave @3xl:hidden">{detalhes(musica)}{letra}</p>
        <div className="relative z-1"><Situacao musica={musica} /></div>
      </div>
      <div className="relative z-1 -mr-2 flex items-center justify-end @max-3xl:col-start-3 @max-3xl:row-start-1">
        {audio && <Player arquivo={audio} nome={musica.nome} className="size-10 bg-destaque text-destaque-tinta" />}
        <Menu
          alvo={musica.nome}
          className=""
          itens={[
            [t.agenda.editar, Pencil, aoEditar],
            ...(link ? [[t.repertorio.ouvir, ExternalLink, () => void open(link, '_blank', 'noopener')] as AcaoDoItem] : []),
            [t.agenda.excluir, Trash2, aoExcluir],
          ]}
        />
      </div>
    </li>
  )
}

function Situacao({ musica }: { musica: Musica }) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberta, setAberta] = useState(false)
  const muda = async (status: StatusMusica) => {
    if (status === musica.status) return
    await tenta(api('PUT', `/musicas/${musica.id}`, { status }))
    void memoria.invalidateQueries()
  }
  return (
    <>
      <button ref={botao} aria-haspopup="listbox" aria-expanded={aberta} className={`flex min-h-10 items-center gap-1 rounded-lg pr-2 pl-3 text-[15px] font-bold ${cores[musica.status]}`} aria-label={`${t.repertorio.situacao}: ${musica.nome}, ${t.repertorio.situacoes[musica.status]}`} onClick={() => setAberta(true)}>
        {t.repertorio.situacoes[musica.status]} <ChevronDown size={16} />
      </button>
      {aberta && (
        <Lista
          ancora={botao}
          rotulo={t.repertorio.situacao}
          atual={musica.status}
          itens={situacoes.map((s) => ({ valor: s, nome: t.repertorio.situacoes[s], icone: <i className={`size-3.5 rounded-full ${bolinhas[s]}`} /> }))}
          aoEscolher={(s) => void muda(s as StatusMusica)}
          aoFechar={() => setAberta(false)}
        />
      )}
    </>
  )
}

function Andamento({ musicas }: { musicas: Musica[] }) {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  const prontas = musicas.filter((m) => m.status === 'PRONTA').length
  const total = musicas.reduce((soma, m) => soma + (m.duracao ?? 0), 0)
  return (
    <div className="mb-3"><Palco foto={banda?.banda.foto} estilo={banda?.banda.generoMusical} className={palcoBaixo}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 md:w-1/2">
        <h2 className="text-2xl">{prontas} {t.agenda.de} {musicas.length} {t.repertorio.prontas}</h2>
        {total > 0 && <p className="text-suave">{t.repertorio.tempoTotal}: {tempo(total)}</p>}
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/20 md:w-1/2"><i className="block h-full rounded-full bg-brilho transition-[width] duration-500" style={{ width: `${(prontas / musicas.length) * 100}%` }} /></div>
    </Palco></div>
  )
}

function FormularioMusica({ bandaId, musica, aoFechar }: { bandaId: number; musica?: Musica; aoFechar: () => void }) {
  const { t } = usePreferencias()
  // Se só o envio do arquivo falhar, tentar de novo não cria a música outra vez
  const [salva, setSalva] = useState(musica)
  const [temArquivo, setTemArquivo] = useState(false)
  const [campos, setCampos] = useState({
    nome: musica?.nome ?? '',
    origem: musica?.origem ?? '',
    bpm: String(musica?.bpm ?? ''),
    duracao: musica?.duracao ? tempo(musica.duracao) : '',
    link: musica?.link ?? '',
    capa: musica?.capa ?? '',
  })
  const muda = (novos: Partial<typeof campos>) => setCampos((atuais) => ({ ...atuais, ...novos }))
  const liga = (nome: keyof typeof campos) => ({ name: nome, value: campos[nome], onChange: (e: ChangeEvent<HTMLInputElement>) => muda({ [nome]: e.target.value }) })

  const [termo, setTermo] = useState('')
  const [digitado, setDigitado] = useState('')
  useEffect(() => {
    const espera = setTimeout(() => setTermo(digitado.trim()), 350)
    return () => clearTimeout(espera)
  }, [digitado])
  const { data: achadas } = useQuery({
    queryKey: ['musicas', termo],
    queryFn: () => api<MusicaAchada[]>('GET', `/musicas/busca?${new URLSearchParams({ nome: termo })}`),
    enabled: termo.length > 2,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
  const escolhida = useRef(0)
  const preenche = (m: MusicaAchada) => {
    escolhida.current = m.id
    // O link que a pessoa colou fica; o da sugestão anterior sai
    const link = !campos.link || campos.link.startsWith('https://www.deezer.com/track/') ? m.link : campos.link
    muda({ nome: m.nome, origem: m.artista, duracao: m.duracao ? tempo(m.duracao) : '', bpm: '', link, capa: m.capa ?? '' })
    api<number>('GET', `/musicas/busca/${m.id}/andamento`).then(
      (bpm) => bpm > 0 && escolhida.current === m.id && setCampos((atuais) => ({ ...atuais, bpm: atuais.bpm || String(bpm) })),
      () => {},
    )
  }
  return (
    <Janela larga titulo={musica ? t.agenda.editar : t.repertorio.nova} aoFechar={aoFechar}>
      <Formulario
        duas
        botao={t.agenda.salvar}
        enviar={async ({ tipo, instrumento, arquivo, ...dados }) => {
          const segundos = leTempo(dados.duracao)
          if (segundos === undefined) throw new ErroApi(0, t.repertorio.duracaoErrada)
          const corpo = { ...dados, capa: campos.capa, duracao: segundos, bpm: Number(dados.bpm), letra: dados.letra.replaceAll('\r\n', '\n') }
          const nova = await (salva ? api<Musica>('PUT', `/musicas/${salva.id}`, { ...corpo, versao: salva.versao }).catch(buscaSeMudou) : api<Musica>('POST', `/musicas/banda/${bandaId}`, corpo))
          setSalva(nova)
          try {
            if (temArquivo) await enviaDaMusica(nova.id, { tipo, instrumento, arquivo }, t.foto.naoAbriu)
          } finally {
            void memoria.invalidateQueries()
          }
          aoFechar()
        }}
      >
        <CampoSugestao
          rotulo={t.repertorio.nome}
          dica={t.repertorio.dicaNome}
          name="nome"
          maxLength={255}
          value={campos.nome}
          opcoes={digitado.trim().length > 2 ? (achadas ?? []) : []}
          mostra={(m) => [m.nome, m.artista]}
          aoDigitar={(nome) => {
            muda({ nome })
            setDigitado(nome)
          }}
          aoEscolher={preenche}
        />
        {campos.capa && <div className="surge flex items-center gap-3 rounded-xl bg-aba p-2.5"><Capa capa={campos.capa} nome={campos.nome} className="size-14" /> <b className="min-w-0 break-words">{campos.nome}</b></div>}
        <Campo rotulo={t.repertorio.artista} {...liga('origem')} required={false} maxLength={100} />
        <Opcoes rotulo={t.repertorio.situacao} name="status" inicial={musica?.status ?? 'NOVA'} itens={situacoes.map((s) => ({ valor: s, nome: t.repertorio.situacoes[s] }))} />
        <div className="grid grid-cols-3 gap-3">
          <Campo rotulo={t.repertorio.tom} name="tom" required={false} maxLength={10} placeholder="Am" defaultValue={musica?.tom ?? ''} />
          <Campo rotulo={t.repertorio.batida} {...liga('bpm')} required={false} inputMode="numeric" mascara={inteiro(400)} placeholder="120" />
          <Campo rotulo={t.repertorio.duracao} {...liga('duracao')} required={false} inputMode="numeric" mascara={duracao} placeholder="3:35" />
        </div>
        <Campo rotulo={t.repertorio.link} dica={t.repertorio.dicaLink} {...liga('link')} required={false} maxLength={500} inputMode="url" placeholder="https://" />
        {/* Ocupa duas linhas para o arquivo subir para o lado dela */}
        <div className="md:row-span-2">
          <Texto rotulo={t.repertorio.letra} name="letra" maxLength={20000} defaultValue={musica?.letra ?? ''} wrap="off" spellCheck={false} className={`${estiloCampo} !h-auto max-h-80 min-h-28 resize-none py-3 font-mono font-medium [field-sizing:content]`} />
          <p className="mt-1.5 text-[15px] text-suave">{t.repertorio.dicaLetra}</p>
        </div>
        {!musica && <CampoArquivo rotulo={t.repertorio.anexo} required={false} aoEscolher={setTemArquivo} />}
      </Formulario>
    </Janela>
  )
}
