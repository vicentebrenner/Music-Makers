import { FileText, Paperclip, X } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { abreArquivo, enviaArquivo, enviaDaMusica, TODOS } from '../api/arquivos'
import { ErroApi, type Arquivo } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { instrumentos, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { BotaoIcone } from './BotaoIcone'
import { Excluir } from './Excluir'
import { Campo, Formulario, Opcoes } from './Formulario'
import { Janela } from './Janela'

const estilo = 'flex min-h-11 max-w-full items-center gap-2 rounded-full px-4 text-[15px] font-semibold'

// Cada um lê de um jeito: cifra para o violão, partitura para a gaita, letra para quem canta
export function TipoArquivo() {
  const { t, idioma } = usePreferencias()
  return (
    <div className="grid grid-cols-2 gap-3">
      <Opcoes rotulo={t.agenda.tipo} name="tipo" defaultValue="PARTITURA">
        {(['PARTITURA', 'CIFRA', 'TABLATURA', 'LETRA'] as const).map((tipo) => (
          <option key={tipo} value={tipo}>{t.arquivos.tipos[tipo]}</option>
        ))}
      </Opcoes>
      <Opcoes rotulo={t.arquivos.paraQuem} name="instrumento" defaultValue={TODOS}>
        <option value={TODOS}>{t.arquivos.todos}</option>
        {Object.keys(instrumentos).map((nome) => <option key={nome} value={nome}>{noIdioma(nome, instrumentos, idioma)}</option>)}
      </Opcoes>
    </div>
  )
}

export function CampoArquivo(props: ComponentProps<typeof Campo>) {
  const { t } = usePreferencias()
  return (
    <Campo
      dica={t.arquivos.dica}
      name="arquivo"
      type="file"
      accept="application/pdf,image/jpeg,image/png,image/webp"
      className="content-center file:mr-3 file:rounded-full file:bg-fundo file:px-3 file:py-1.5 file:font-bold"
      {...props}
    />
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
            <button className="flex min-h-11 min-w-0 items-center gap-2" onClick={() => abre(arquivo.id)}>
              <FileText size={18} className="shrink-0" />
              <span className="truncate">{nome(arquivo)}</span>
            </button>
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

export function Anexar({ dono, alvo, comprovante }: { dono: number; alvo: string; comprovante?: boolean }) {
  const { t } = usePreferencias()
  const [enviando, setEnviando] = useState(false)
  const nome = comprovante ? t.arquivos.anexarComprovante : t.arquivos.anexar
  return (
    <>
      <BotaoIcone nome={nome} alvo={alvo} Icone={Paperclip} aoClicar={() => setEnviando(true)} />
      {enviando && (
        <Janela titulo={nome} aoFechar={() => setEnviando(false)}>
          <Formulario
            botao={t.arquivos.enviar}
            enviar={async (dados) => {
              await (comprovante ? enviaArquivo('COMPROVANTE', dono, dados.arquivo as unknown as File) : enviaDaMusica(dono, dados))
              void memoria.invalidateQueries()
              setEnviando(false)
            }}
          >
            {!comprovante && <TipoArquivo />}
            <CampoArquivo rotulo={t.arquivos.arquivo} />
          </Formulario>
        </Janela>
      )}
    </>
  )
}
