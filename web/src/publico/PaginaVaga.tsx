import { useEffect } from 'react'
import { useParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { esqueceVolta } from '../conta/volta'
import { DetalheVaga } from '../vagas/Detalhe'
import { Pagina } from './Pagina'

export function VagaCompartilhada() {
  const busca = useBusca<Vaga>(`/publico/vagas/${Number(useParams().id)}`)
  useEffect(esqueceVolta, [])
  return (
    <Pagina busca={busca}>
      {busca.dados && <div className="mx-auto max-w-4xl"><DetalheVaga vaga={busca.dados} /></div>}
    </Pagina>
  )
}
