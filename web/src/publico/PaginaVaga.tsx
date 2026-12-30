import { useEffect } from 'react'
import { useParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { esqueceVolta } from '../conta/volta'
import { usePreferencias } from '../preferencias/contexto'
import { useCor } from '../preferencias/useCor'
import { DetalheVaga } from '../vagas/Detalhe'
import { DenunciarVaga } from '../vagas/DenunciarVaga'
import { Pagina } from './Pagina'

export function VagaCompartilhada() {
  const { t } = usePreferencias()
  const busca = useBusca<Vaga>(`/publico/vagas/${Number(useParams().id)}`)
  useEffect(esqueceVolta, [])
  useCor(busca.dados?.banda.cor)
  return (
    <Pagina busca={busca} semPagina={t.vagas.sumiu}>
      {busca.dados && <div className="mx-auto max-w-4xl"><DetalheVaga vaga={busca.dados} />{busca.dados.aberta && <DenunciarVaga vaga={busca.dados} />}</div>}
    </Pagina>
  )
}
