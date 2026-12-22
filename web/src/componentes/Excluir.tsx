import { memoria } from '../api/useBusca'
import { api } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { Confirma } from './Confirma'

type Props = { nome: string; texto: string; botao?: string; caminho: string; aoFechar: () => void; depois?: () => void }

export function Excluir({ nome, texto, botao, caminho, aoFechar, depois }: Props) {
  const { t } = usePreferencias()
  return (
    <Confirma
      perigo
      titulo={nome}
      texto={texto}
      botao={botao ?? t.agenda.excluir}
      aoFechar={aoFechar}
      enviar={async () => {
        await api('DELETE', caminho)
        void memoria.invalidateQueries()
        depois?.()
      }}
    />
  )
}
