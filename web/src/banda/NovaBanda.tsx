import { memoria } from '../api/useBusca'
import { Janela } from '../componentes/Janela'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { usePreferencias } from '../preferencias/contexto'

export function NovaBanda({ titulo, escolhe, aoFechar }: { titulo: string; escolhe: (id: number) => void; aoFechar: () => void }) {
  const { t } = usePreferencias()
  return (
    <Janela larga titulo={titulo} aoFechar={aoFechar}>
      <FormularioBanda
        duas
        botao={t.perfil.comecoGestor.botao}
        aoSalvar={async (id) => {
          await memoria.invalidateQueries()
          escolhe(id)
          aoFechar()
        }}
      />
    </Janela>
  )
}
