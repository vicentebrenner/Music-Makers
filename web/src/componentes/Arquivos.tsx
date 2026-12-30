import { FileText, Paperclip, X } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { abreArquivo, ehAudio, enviaArquivo, enviaDaMusica, TODOS } from '../api/arquivos'
import { ErroApi, type Arquivo } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { emItens, instrumentos, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { BotaoIcone } from './BotaoIcone'
import { estiloLeve } from './estilos'
import { Excluir } from './Excluir'
import { Campo, Formulario } from './Formulario'
import { Opcoes } from './Opcoes'
import { Janela } from './Janela'
import { Player } from './Player'

const estilo = 'flex min-h-11 max-w-full items-center gap-2 rounded-lg px-4 text-[15px] font-semibold'

// Cada um lê de um jeito: cifra para o violão, partitura para a gaita, letra para quem canta
function TipoArquivo() {
  const { t, idioma } = usePreferencias()
  return (
    <div className="grid grid-cols-2 gap-3">
      <Opcoes rotulo={t.agenda.tipo} name="tipo" inicial="PARTITURA" itens={(['PARTITURA', 'CIFRA', 'TABLATURA', 'LETRA'] as const).map((tipo) => ({ valor: tipo, nome: t.arquivos.tipos[tipo] }))} />
      <Opcoes rotulo={t.arquivos.paraQuem} name="instrumento" inicial={TODOS} itens={[{ valor: TODOS, nome: t.arquivos.todos }, ...emItens(instrumentos, idioma)]} />
    </div>
  )
}

// Áudio não tem tipo nem instrumento: serve para a banda toda
export function CampoArquivo({ comprovante, aoEscolher, ...props }: Omit<ComponentProps<typeof Campo>, 'onChange'> & { comprovante?: boolean; aoEscolher?: (temArquivo: boolean) => void }) {
  const { t } = usePreferencias()
  const [arquivo, setArquivo] = useState<File>()
  return (
    <>
      {/* O campo do navegador fala o idioma dele: fica invisível por cima do nosso */}
      <Campo
        dica={comprovante ? t.arquivos.dica : t.arquivos.dicaMusica}
        name="arquivo"
        type="file"
        accept={`application/pdf,image/*,.heic,.heif,.tif,.tiff${comprovante ? '' : ',audio/*,.mp3,.m4a,.wav,.ogg,.opus,.flac,.aac'}`}
        className="cursor-pointer text-transparent file:invisible"
        porCima={
          <span className="pointer-events-none absolute inset-y-0 left-2 right-4 flex items-center gap-3" aria-hidden="true">
            <span className="shrink-0 rounded-lg bg-fundo px-3 py-1.5 font-bold">{t.arquivos.escolher}</span>
            <span className={`truncate ${arquivo ? '' : 'text-suave'}`}>{arquivo?.name ?? t.arquivos.nenhum}</span>
          </span>
        }
        onChange={(e) => {
          setArquivo(e.target.files?.[0])
          aoEscolher?.(Boolean(e.target.files?.length))
        }}
        {...props}
      />
      {!comprovante && arquivo && !ehAudio(arquivo) && <TipoArquivo />}
    </>
  )
}

// Sem dono, a lista é só para abrir
export function Arquivos({ arquivos, dono, comprovante }: { arquivos: Arquivo[]; dono?: number; comprovante?: boolean }) {
  const { t, idioma } = usePreferencias()
  const [erro, setErro] = useState('')
  const [todos, setTodos] = useState(false)
  const [excluindo, setExcluindo] = useState<Arquivo>()
  const abre = (id: number) => {
    setErro('')
    abreArquivo(id).catch((e) => setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao))
  }

  // Primeiro o do instrumento da pessoa e o que serve para todos. O dos outros fica a um toque
  const meus = arquivos.filter((a) => a.meu)
  const lista = todos || meus.length === 0 ? arquivos : meus
  const nome = (a: Arquivo) => (comprovante ? a.nome : `${t.arquivos.tipos[a.tipo]}${a.instrumento ? ` · ${noIdioma(a.instrumento, instrumentos, idioma)}` : ''}: ${a.nome}`)

  if (arquivos.length === 0) return null
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {lista.map((arquivo) => (
          <li key={arquivo.id} className={`${estilo} bg-fundo ${dono ? 'pr-1' : ''}`}>
            {arquivo.tipo === 'AUDIO' ? (
              <span className="-ml-3 flex min-w-0 items-center gap-2"><Player arquivo={arquivo} nome={arquivo.nome} className="size-9 bg-destaque text-destaque-tinta" /> <span className="truncate">{arquivo.nome}</span></span>
            ) : (
              <button className="flex min-h-11 min-w-0 items-center gap-2" onClick={() => abre(arquivo.id)}>
                <FileText size={18} className="shrink-0" />
                <span className="truncate">{nome(arquivo)}</span>
              </button>
            )}
            {dono && (
              <BotaoIcone nome={t.agenda.excluir} alvo={arquivo.nome} Icone={X} className="!size-9 hover:bg-aba" aoClicar={() => setExcluindo(arquivo)} />
            )}
          </li>
        ))}
        {lista.length < arquivos.length && (
          <li><button className={`${estilo} text-suave underline`} onClick={() => setTodos(true)}>{t.arquivos.outros} ({arquivos.length - lista.length})</button></li>
        )}
      </ul>
      {erro && <div className="mt-2"><Erro texto={erro} /></div>}
      {excluindo && (
        <Excluir nome={t.arquivos.excluir} texto={excluindo.nome} caminho={`/arquivos/${excluindo.id}`} aoFechar={() => setExcluindo(undefined)} />
      )}
    </>
  )
}

// "Anexar" ou a quantidade. Com "novo", um botão que só envia. No celular só o clipe e o número, a não ser que venha "inteiro". No toque, a lista e o envio
export function Anexos({ arquivos, dono, alvo, comprovante, inteiro, novo }: { arquivos: Arquivo[]; dono: number; alvo: string; comprovante?: boolean; inteiro?: boolean; novo?: boolean }) {
  const { t } = usePreferencias()
  const [aberto, setAberto] = useState(false)
  // Volta o formulário ao começo depois de cada envio
  const [envios, setEnvios] = useState(0)
  const quantos = arquivos.length
  const nome = quantos === 0 ? (comprovante ? t.arquivos.comprovante : t.arquivos.anexarCurto) : quantos === 1 ? t.arquivos.um : `${quantos} ${t.arquivos.varios}`
  return (
    <>
      <button type="button" className={novo ? `${estiloLeve} bg-aba` : 'inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-[15px] font-bold transition-colors hover:bg-fundo'} aria-label={`${nome}: ${alvo}`} onClick={() => setAberto(true)}><Paperclip size={17} /> <span className={inteiro || novo ? '' : 'max-md:sr-only'}>{nome}</span>{!inteiro && quantos > 0 && <span className="md:hidden" aria-hidden="true">{quantos}</span>}</button>
      {aberto && (
        <Janela titulo={alvo} aoFechar={() => setAberto(false)}>
          {quantos > 0 && <div className="mb-6 rounded-xl bg-aba p-3"><Arquivos arquivos={arquivos} dono={dono} comprovante={comprovante} /></div>}
          <Formulario
            key={envios}
            botao={t.arquivos.enviar}
            enviar={async (dados) => {
              await (comprovante ? enviaArquivo('COMPROVANTE', dono, dados.arquivo as unknown as File, t.foto.naoAbriu) : enviaDaMusica(dono, dados, t.foto.naoAbriu))
              await memoria.invalidateQueries()
              if (novo) return setAberto(false)
              setEnvios(envios + 1)
            }}
          >
            <CampoArquivo comprovante={comprovante} rotulo={comprovante ? t.arquivos.anexarComprovante : t.arquivos.anexar} />
          </Formulario>
        </Janela>
      )}
    </>
  )
}
