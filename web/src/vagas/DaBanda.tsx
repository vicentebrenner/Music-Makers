import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Falha } from '../componentes/Falha'
import { usePreferencias } from '../preferencias/contexto'
import { CartaoVaga } from './CartaoVaga'

export function DaBanda({ bandaId }: { bandaId: number }) {
  const { t } = usePreferencias()
  const { dados, falhou, recarrega } = useBusca<Vaga[]>(`/vagas/banda/${bandaId}`)
  return (
    <>
      {falhou && <Falha tentar={recarrega} />}
      <ul className="grid gap-3 lg:grid-cols-2">
        {dados?.map((v) => <CartaoVaga key={v.id} vaga={v} />)}
      </ul>
      {dados?.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.vagas.bandaVazia}</p>}
    </>
  )
}
