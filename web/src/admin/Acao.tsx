import { api } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Confirma } from '../componentes/Confirma'

export type Pedido = { titulo: string; texto: string; botao: string; perigo?: boolean; metodo: 'POST' | 'PUT' | 'DELETE'; caminho: string; corpo?: object }

export function Acao({ metodo, caminho, corpo, depois, aoFechar, ...confirma }: Pedido & { depois?: () => void; aoFechar: () => void }) {
  return (
    <Confirma
      {...confirma}
      aoFechar={aoFechar}
      enviar={async () => {
        await api(metodo, caminho, corpo)
        await memoria.invalidateQueries()
        depois?.()
      }}
    />
  )
}
