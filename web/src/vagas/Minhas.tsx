import { Megaphone } from 'lucide-react'
import type { Candidatura } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { CartaoVaga } from './CartaoVaga'

export function Minhas() {
  const { t } = usePreferencias()
  const { dados, falhou, recarrega } = useBusca<Candidatura[]>('/candidaturas/minhas')
  return (
    <>
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando />}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {dados?.map(({ id, status, vaga }) => <CartaoVaga key={id} vaga={{ ...vaga!, candidatura: { id, status } }} />)}
      </ul>
      {dados?.length === 0 && <Vazio Icone={Megaphone} texto={t.vagas.semCandidatura} />}
    </>
  )
}
