import { FileText, Paperclip, X } from 'lucide-react'
import { useState, type ComponentProps } from 'react'
import { abreArquivo, enviaArquivo } from '../api/arquivos'
import { ErroApi, type Arquivo } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { Excluir } from './Excluir'
import { Campo, Formulario, Opcoes } from './Formulario'
import { Janela } from './Janela'

const estilo = 'flex min-h-11 max-w-full items-center gap-2 rounded-full px-4 text-[15px] font-semibold'

export function TipoArquivo() {
  const { t } = usePreferencias()
  return (
    <Opcoes rotulo={t.agenda.tipo} name="tipo" defaultValue="PARTITURA">
      {(['PARTITURA', 'CIFRA', 'LETRA'] as const).map((tipo) => (
        <option key={tipo} value={tipo}>{t.arquivos.tipos[tipo]}</option>
      ))}
    </Opcoes>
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
  const { t } = usePreferencias()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [excluindo, setExcluindo] = useState<Arquivo>()
  const abre = (id: number) => {
    setErro('')
    abreArquivo(id).catch((e) => setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao))
  }

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {arquivos.map((arquivo) => (
          <li key={arquivo.id} className={`${estilo} bg-fundo ${dono ? 'pr-1' : ''}`}>
            <button className="flex min-h-11 min-w-0 items-center gap-2" onClick={() => abre(arquivo.id)}>
              <FileText size={18} className="shrink-0" />
              <span className="truncate">{comprovante ? arquivo.nome : `${t.arquivos.tipos[arquivo.tipo]}: ${arquivo.nome}`}</span>
            </button>
            {dono && (
              <button className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-aba" aria-label={`${t.agenda.excluir}: ${arquivo.nome}`} onClick={() => setExcluindo(arquivo)}>
                <X size={16} />
              </button>
            )}
          </li>
        ))}
        {dono && (
          <li>
            <button className={`${estilo} border-2 border-dashed border-suave/40 text-suave transition-colors hover:text-tinta`} onClick={() => setEnviando(true)}>
              <Paperclip size={16} /> {comprovante ? t.arquivos.tipos.COMPROVANTE : t.arquivos.anexar}
            </button>
          </li>
        )}
      </ul>
      {erro && <div className="mt-2"><Erro texto={erro} /></div>}
      {enviando && dono && (
        <Janela titulo={comprovante ? t.arquivos.tipos.COMPROVANTE : t.arquivos.anexar} aoFechar={() => setEnviando(false)}>
          <Formulario
            botao={t.arquivos.enviar}
            enviar={async (dados) => {
              await enviaArquivo(comprovante ? 'COMPROVANTE' : (dados.tipo as Arquivo['tipo']), dono, dados.arquivo as unknown as File)
              void memoria.invalidateQueries()
              setEnviando(false)
            }}
          >
            {!comprovante && <TipoArquivo />}
            <CampoArquivo rotulo={t.arquivos.arquivo} />
          </Formulario>
        </Janela>
      )}
      {excluindo && (
        <Excluir nome={t.arquivos.excluir} texto={excluindo.nome} caminho={`/arquivos/${excluindo.id}`} aoFechar={() => setExcluindo(undefined)} />
      )}
    </>
  )
}
