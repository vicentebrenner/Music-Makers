import { memoria } from '../api/useBusca'
import { api } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { Formulario } from './Formulario'
import { Janela } from './Janela'

type Props = { nome: string; texto: string; botao?: string; caminho: string; aoFechar: () => void; depois?: () => void }

export function Excluir({ nome, texto, botao, caminho, aoFechar, depois }: Props) {
  const { t } = usePreferencias()
  return (
    <Janela titulo={nome} aoFechar={aoFechar}>
      <p className="mb-5 text-wrap">{texto}</p>
      <Formulario
        botao={botao ?? t.agenda.excluir}
        enviar={async () => {
          await api('DELETE', caminho)
          void memoria.invalidateQueries()
          aoFechar()
          depois?.()
        }}
      />
    </Janela>
  )
}
