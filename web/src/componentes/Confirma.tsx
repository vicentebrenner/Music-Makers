import { Formulario } from './Formulario'
import { Janela } from './Janela'

type Props = { titulo: string; texto: string; botao: string; perigo?: boolean; enviar: () => Promise<void>; aoFechar: () => void }

export function Confirma({ titulo, texto, botao, perigo, enviar, aoFechar }: Props) {
  return (
    <Janela titulo={titulo} aoFechar={aoFechar}>
      <p className="mb-5 text-wrap break-words">{texto}</p>
      <Formulario
        botao={botao}
        perigo={perigo}
        enviar={async () => {
          await enviar()
          aoFechar()
        }}
      />
    </Janela>
  )
}
