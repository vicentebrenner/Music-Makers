import { useBusca } from '../api/useBusca'
import type { Vaga } from '../api/cliente'
import { Carregando } from '../componentes/Carregando'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { DenunciarVaga } from './DenunciarVaga'
import { DetalheVaga } from './Detalhe'

// A vaga por cima da lista, sem sair da busca
export function JanelaVaga({ id, aoFechar }: { id: number; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { dados: vaga, falhou, sumiu } = useBusca<Vaga>(`/publico/vagas/${id}`)
  return (
    <Janela titulo={vaga?.titulo ?? t.vagas.titulo} aoFechar={aoFechar}>
      {!vaga && !falhou && <Carregando quantos={1} className="" />}
      {falhou && <p className="text-wrap">{sumiu ? t.vagas.sumiu : t.formulario.semConexao}</p>}
      {vaga && <DetalheVaga vaga={vaga} onde="janela" />}
      {vaga?.aberta && <DenunciarVaga vaga={vaga} depois={aoFechar} />}
    </Janela>
  )
}
