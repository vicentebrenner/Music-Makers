import { Megaphone } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { CartaoVaga } from './CartaoVaga'

export function DaBanda({ bandaId, children }: { bandaId: number; children: ReactNode }) {
  const { t } = usePreferencias()
  const { dados, falhou, recarrega } = useBusca<Vaga[]>(`/vagas/banda/${bandaId}`)
  return (
    <>
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando />}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {dados?.map((v) => <CartaoVaga key={v.id} vaga={v} daBanda />)}
      </ul>
      {dados?.length === 0 && <Vazio Icone={Megaphone} texto={t.vagas.bandaVazia}>{children}</Vazio>}
    </>
  )
}
