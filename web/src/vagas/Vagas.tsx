import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Candidatura, Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { estiloBotao } from '../componentes/estilos'
import { Titulo } from '../componentes/Titulo'
import { usePreferencias } from '../preferencias/contexto'
import { DaBanda } from './DaBanda'
import { FormularioVaga } from './FormularioVaga'
import { JanelaVaga } from './JanelaVaga'
import { Minhas } from './Minhas'
import { Procurar } from './Procurar'

type Aba = 'banda' | 'procurar' | 'minhas'

export function Vagas() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  const [busca, setBusca] = useSearchParams()
  const [criando, setCriando] = useState(false)
  const gestor = Boolean(banda?.gestor)
  const { dados: daBanda } = useBusca<Vaga[]>(gestor ? `/vagas/banda/${banda!.banda.id}` : null)
  const { dados: achadas } = useBusca<{ total: number }>('/vagas')
  const { dados: minhas } = useBusca<Candidatura[]>('/candidaturas/minhas')
  const abas: [Aba, string, number | undefined][] = [
    ...(gestor ? [['banda', t.vagas.daBanda, daBanda?.length] as [Aba, string, number | undefined]] : []),
    ['procurar', t.vagas.procurar, achadas?.total],
    ['minhas', t.vagas.minhas, minhas?.length],
  ]
  const aba = abas.find(([valor]) => valor === busca.get('aba'))?.[0] ?? abas[0][0]
  const aberta = Number(busca.get('vaga'))
  const publicar = gestor && <button className={estiloBotao} onClick={() => setCriando(true)}><Plus size={20} /> {t.vagas.publicar}</button>

  return (
    <>
      <Titulo texto={t.vagas.titulo}>{publicar}</Titulo>
      <div role="group" aria-label={t.vagas.titulo} className="mb-6 flex rounded-[28px] bg-aba p-1.5 lg:w-fit">
        {abas.map(([valor, nome, quantas]) => (
          <button
            key={valor}
            aria-pressed={aba === valor}
            className="group flex min-h-12 flex-1 items-center justify-center gap-x-2 rounded-3xl px-2 py-1.5 leading-tight font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta max-lg:flex-col max-lg:text-[15px] lg:px-5 lg:whitespace-nowrap"
            onClick={() => setBusca({ aba: valor }, { replace: true })}
          >
            {nome} <span className="opacity-75">{quantas ?? ' '}</span>
          </button>
        ))}
      </div>
      {aba === 'procurar' && <Procurar />}
      {aba === 'minhas' && <Minhas />}
      {aba === 'banda' && <DaBanda bandaId={banda!.banda.id}>{publicar}</DaBanda>}
      {aberta > 0 && <JanelaVaga id={aberta} aoFechar={() => setBusca({ aba }, { replace: true })} />}
      {criando && (
        <FormularioVaga
          banda={banda!.banda}
          aoFechar={() => setCriando(false)}
          aoSalvar={() => setBusca({ aba: 'banda' }, { replace: true })}
        />
      )}
    </>
  )
}
