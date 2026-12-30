import { Guitar, Plus, UserSearch } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Candidatura } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { estiloBotao } from '../componentes/estilos'
import { Escolha } from '../componentes/Escolha'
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
  const { dados: achadas } = useBusca<{ total: number }>('/vagas')
  const { dados: minhas } = useBusca<Candidatura[]>('/candidaturas/minhas')
  const daBusca: [Aba, string, number | undefined][] = [
    ['procurar', t.vagas.procurar, achadas?.total],
    ['minhas', t.vagas.minhas, minhas?.length],
  ]
  const aba = daBusca.find(([valor]) => valor === busca.get('aba'))?.[0] ?? (gestor ? 'banda' : 'procurar')
  const abre = (nova: Aba) => setBusca({ aba: nova }, { replace: true })
  const aberta = Number(busca.get('vaga'))
  const publicar = gestor && <button className={estiloBotao} onClick={() => setCriando(true)}><Plus size={20} /> {t.vagas.publicar}</button>

  return (
    <>
      <Titulo texto={t.vagas.titulo}>{aba === 'banda' && publicar}</Titulo>
      {gestor && (
        <div className="mb-4 sm:w-fit">
          <Escolha rotulo={t.vagas.titulo} atual={aba === 'banda' ? 'banda' : 'procurar'} opcoes={[['banda', t.vagas.procuroMusico, UserSearch], ['procurar', t.vagas.procuroBanda, Guitar]]} aoEscolher={abre} />
        </div>
      )}
      {aba !== 'banda' && (
        <div role="group" aria-label={t.vagas.procuroBanda} className="mb-6 flex gap-x-6 border-b border-linha">
          {daBusca.map(([valor, nome, quantas]) => (
            <button key={valor} aria-pressed={aba === valor} className="-mb-px min-h-12 border-b-2 border-transparent font-bold text-suave aria-pressed:border-tinta aria-pressed:text-tinta" onClick={() => abre(valor)}>
              {nome} <span className="opacity-75">{quantas ?? ' '}</span>
            </button>
          ))}
        </div>
      )}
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
