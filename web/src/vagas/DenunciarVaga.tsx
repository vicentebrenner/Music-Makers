import { useNavigate } from 'react-router'
import type { Vaga } from '../api/cliente'
import { Bloquear } from '../publico/Bloquear'
import { Denunciar, estiloDiscreto } from '../publico/Denunciar'

export function DenunciarVaga({ vaga }: { vaga: Vaga }) {
  const vai = useNavigate()
  return (
    <Denunciar tipo="VAGA" alvo={String(vaga.id)}>
      <Bloquear origem="VAGA" alvo={vaga.id} nome={vaga.banda.nome} className={estiloDiscreto} depois={() => void vai('/vagas')} />
    </Denunciar>
  )
}
