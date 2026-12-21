import type { Candidatura } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Falha } from '../componentes/Falha'
import { usePreferencias } from '../preferencias/contexto'
import { CartaoVaga } from './CartaoVaga'

export function Minhas() {
  const { t } = usePreferencias()
  const { dados, falhou, recarrega } = useBusca<Candidatura[]>('/candidaturas/minhas')
  return (
    <>
      {falhou && <Falha tentar={recarrega} />}
      <ul className="grid gap-3 lg:grid-cols-2">
        {dados?.map(({ id, status, vaga }) => <CartaoVaga key={id} vaga={{ ...vaga!, candidatura: { id, status } }} />)}
      </ul>
      {dados?.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.vagas.semCandidatura}</p>}
    </>
  )
}
