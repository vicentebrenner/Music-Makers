import { Check, ChevronDown, ExternalLink, Music, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { enviaArquivo } from '../api/arquivos'
import { api, tenta, ErroApi, type Arquivo, type Musica, type StatusMusica } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Anexar, Arquivos, CampoArquivo, TipoArquivo } from '../componentes/Arquivos'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { Escolha } from '../componentes/Escolha'
import { estiloBotao, estiloCampo, estiloIcone } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Campo, Formulario, Opcoes } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { detalhes, leTempo, semAcento, tempo } from './tempo'

const situacoes: StatusMusica[] = ['NOVA', 'EM_ESTUDO', 'PRONTA']

export function Repertorio() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  const { dados, falhou, recarrega } = useBusca<Musica[]>(banda ? `/musicas/banda/${banda.banda.id}` : null)
  const [busca, setBusca] = useState('')
  const [situacao, setSituacao] = useState<StatusMusica | 'TODAS'>('TODAS')
  const [editando, setEditando] = useState<Musica | 'nova'>()
  const [excluindo, setExcluindo] = useState<Musica>()
  const lista = dados?.filter(
    (m) => (situacao === 'TODAS' || m.status === situacao) && semAcento(`${m.nome} ${m.origem ?? ''}`).includes(semAcento(busca)),
  )
  const nova = <button className={estiloBotao} onClick={() => setEditando('nova')}><Plus size={20} /> {t.repertorio.nova}</button>

  return (
    <>
      <Titulo texto={t.repertorio.titulo} descricao={t.repertorio.sobre}>
        {nova}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      {dados && dados.length > 0 && <Andamento musicas={dados} />}
      {dados && dados.length > 0 && (
        <div className="mb-6 grid gap-3 lg:grid-cols-[1fr_auto]">
          <input type="search" aria-label={t.repertorio.buscar} placeholder={t.repertorio.buscar} className={estiloCampo} value={busca} onChange={(e) => setBusca(e.target.value)} />
          <Escolha
            rotulo={t.repertorio.situacao}
            atual={situacao}
            opcoes={[['TODAS', t.repertorio.todas], ...situacoes.map((s): [StatusMusica, string] => [s, t.repertorio.situacoes[s]])]}
            aoEscolher={setSituacao}
            className="bg-aba max-sm:text-[15px]"
          />
        </div>
      )}
      {!dados && !falhou && <Carregando />}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {lista?.map((musica) => (
          <Cartao key={musica.id} musica={musica} aoEditar={() => setEditando(musica)} aoExcluir={() => setExcluindo(musica)} />
        ))}
      </ul>
      {lista?.length === 0 && <Vazio Icone={Music} texto={dados?.length ? t.repertorio.nada : t.repertorio.vazio}>{!dados?.length && nova}</Vazio>}
      {editando && banda && <FormularioMusica bandaId={banda.banda.id} musica={editando === 'nova' ? undefined : editando} aoFechar={() => setEditando(undefined)} />}
      {excluindo && (
        <Excluir nome={t.repertorio.excluir} texto={`${excluindo.nome}. ${t.repertorio.excluirTexto}`} caminho={`/musicas/${excluindo.id}`} aoFechar={() => setExcluindo(undefined)} />
      )}
    </>
  )
}

const cores: Record<StatusMusica, string> = { NOVA: 'bg-fundo', EM_ESTUDO: 'bg-(--t-selo) text-(--t-selo-tinta)', PRONTA: 'bg-entrada text-fundo' }

function Cartao({ musica, aoEditar, aoExcluir }: { musica: Musica; aoEditar: () => void; aoExcluir: () => void }) {
  const { t } = usePreferencias()
  return (
    <li className="surge flex min-w-0 flex-col gap-3 rounded-[28px] bg-aba p-5">
      <div>
        <h2 className="text-2xl break-words">{musica.nome}</h2>
        <p className="mt-1.5 break-words text-suave">{[musica.origem, detalhes(musica)].filter(Boolean).join(' · ')}</p>
      </div>
      <Arquivos arquivos={musica.arquivos ?? []} dono={musica.id} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <Situacao musica={musica} />
        <div className="-mr-2 flex">
          {musica.link && (
            <a className={estiloIcone} href={musica.link} target="_blank" rel="noopener noreferrer" aria-label={`${t.repertorio.ouvir}: ${musica.nome}`} title={t.repertorio.ouvir}>
              <ExternalLink size={18} />
            </a>
          )}
          <Anexar dono={musica.id} alvo={musica.nome} />
          <BotaoIcone nome={t.agenda.editar} alvo={musica.nome} Icone={Pencil} aoClicar={aoEditar} />
          <BotaoIcone nome={t.agenda.excluir} alvo={musica.nome} Icone={Trash2} aoClicar={aoExcluir} />
        </div>
      </div>
    </li>
  )
}

function Situacao({ musica }: { musica: Musica }) {
  const { t } = usePreferencias()
  const [aberta, setAberta] = useState(false)
  const muda = async (status: StatusMusica) => {
    setAberta(false)
    if (status === musica.status) return
    await tenta(api('PUT', `/musicas/${musica.id}`, { status }))
    void memoria.invalidateQueries()
  }
  return (
    <>
      <button className={`flex min-h-11 items-center gap-1.5 rounded-full pr-3 pl-4 font-bold ${cores[musica.status]}`} aria-label={`${t.repertorio.situacao}: ${musica.nome}, ${t.repertorio.situacoes[musica.status]}`} onClick={() => setAberta(true)}>
        {t.repertorio.situacoes[musica.status]} <ChevronDown size={16} />
      </button>
      {aberta && (
        <Janela titulo={musica.nome} aoFechar={() => setAberta(false)}>
          <div className="grid gap-2 rounded-[28px] bg-aba p-2">
            {situacoes.map((s) => (
              <button key={s} aria-pressed={s === musica.status} className={`flex min-h-14 items-center justify-between rounded-3xl px-5 text-left text-lg font-bold ${cores[s]}`} onClick={() => muda(s)}>
                {t.repertorio.situacoes[s]} {s === musica.status && <Check size={20} />}
              </button>
            ))}
          </div>
        </Janela>
      )}
    </>
  )
}

function Andamento({ musicas }: { musicas: Musica[] }) {
  const { t } = usePreferencias()
  const prontas = musicas.filter((m) => m.status === 'PRONTA').length
  const total = musicas.reduce((soma, m) => soma + (m.duracao ?? 0), 0)
  return (
    <section className="mb-3 rounded-[28px] bg-aba p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-2xl">{prontas} {t.agenda.de} {musicas.length} {t.repertorio.prontas}</h2>
        {total > 0 && <p className="text-suave">{t.repertorio.tempoTotal}: {tempo(total)}</p>}
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-full bg-fundo"><i className="block h-full rounded-full bg-entrada transition-[width] duration-500" style={{ width: `${(prontas / musicas.length) * 100}%` }} /></div>
    </section>
  )
}

function FormularioMusica({ bandaId, musica, aoFechar }: { bandaId: number; musica?: Musica; aoFechar: () => void }) {
  const { t } = usePreferencias()
  // Se só o envio do arquivo falhar, tentar de novo não cria a música outra vez
  const [salva, setSalva] = useState(musica)
  const [temArquivo, setTemArquivo] = useState(false)
  return (
    <Janela titulo={musica ? t.agenda.editar : t.repertorio.nova} aoFechar={aoFechar}>
      <Formulario
        botao={t.agenda.salvar}
        enviar={async ({ tipo, arquivo, ...dados }) => {
          const duracao = leTempo(dados.duracao)
          if (duracao === undefined) throw new ErroApi(0, t.repertorio.duracaoErrada)
          const corpo = { ...dados, duracao, bpm: Number(dados.bpm) }
          const nova = await (salva ? api<Musica>('PUT', `/musicas/${salva.id}`, corpo) : api<Musica>('POST', `/musicas/banda/${bandaId}`, corpo))
          setSalva(nova)
          try {
            if (temArquivo) await enviaArquivo(tipo as Arquivo['tipo'], nova.id, arquivo as unknown as File)
          } finally {
            void memoria.invalidateQueries()
          }
          aoFechar()
        }}
      >
        <Campo rotulo={t.repertorio.nome} name="nome" maxLength={255} defaultValue={musica?.nome} />
        <Campo rotulo={t.repertorio.artista} name="origem" required={false} maxLength={100} defaultValue={musica?.origem ?? ''} />
        <Opcoes rotulo={t.repertorio.situacao} name="status" defaultValue={musica?.status ?? 'NOVA'}>
          {situacoes.map((s) => <option key={s} value={s}>{t.repertorio.situacoes[s]}</option>)}
        </Opcoes>
        <div className="grid grid-cols-3 gap-3">
          <Campo rotulo={t.repertorio.tom} name="tom" required={false} maxLength={10} placeholder="Am" defaultValue={musica?.tom ?? ''} />
          <Campo rotulo="BPM" name="bpm" required={false} type="number" inputMode="numeric" min={0} max={400} placeholder="120" defaultValue={musica?.bpm ?? ''} />
          <Campo rotulo={t.repertorio.duracao} name="duracao" required={false} maxLength={8} placeholder="3:35" defaultValue={musica?.duracao ? tempo(musica.duracao) : ''} />
        </div>
        <Campo rotulo={t.repertorio.link} dica={t.repertorio.dicaLink} name="link" required={false} maxLength={500} inputMode="url" placeholder="https://" defaultValue={musica?.link ?? ''} />
        {!musica && <CampoArquivo rotulo={t.repertorio.anexo} required={false} onChange={(e) => setTemArquivo(!!e.target.files?.length)} />}
        {temArquivo && <TipoArquivo />}
      </Formulario>
    </Janela>
  )
}
