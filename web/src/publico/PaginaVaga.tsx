import { useEffect } from 'react'
import { useParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { esqueceVolta } from '../conta/volta'
import { usePreferencias } from '../preferencias/contexto'
import { DetalheVaga } from '../vagas/Detalhe'
import { Denunciar } from './Denunciar'
import { Pagina } from './Pagina'

export function VagaCompartilhada() {
  const { t } = usePreferencias()
  const busca = useBusca<Vaga>(`/publico/vagas/${Number(useParams().id)}`)
  useEffect(esqueceVolta, [])
  return (
    <Pagina busca={busca} semPagina={t.vagas.sumiu}>
      {busca.dados && <div className="mx-auto max-w-4xl"><DetalheVaga vaga={busca.dados} />{busca.dados.aberta && <Denunciar tipo="VAGA" alvo={String(busca.dados.id)} />}</div>}
    </Pagina>
  )
}
