import { useNavigate } from 'react-router'
import type { Vaga } from '../api/cliente'
import { Bloquear } from '../publico/Bloquear'
import { Denunciar, estiloDiscreto } from '../publico/Denunciar'

export function DenunciarVaga({ vaga, depois }: { vaga: Vaga; depois?: () => void }) {
  const vai = useNavigate()
  return (
    <Denunciar tipo="VAGA" alvo={String(vaga.id)}>
      <Bloquear origem="VAGA" alvo={vaga.id} nome={vaga.banda.nome} className={estiloDiscreto} pagina={`/v/${vaga.id}`} depois={depois ?? (() => void vai('/vagas'))} />
    </Denunciar>
  )
}
