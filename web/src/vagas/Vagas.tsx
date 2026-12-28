import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useBanda } from '../banda/contexto'
import { Escolha } from '../componentes/Escolha'
import { estiloBotao } from '../componentes/estilos'
import { Titulo } from '../componentes/Titulo'
import { usePreferencias } from '../preferencias/contexto'
import { DaBanda } from './DaBanda'
import { FormularioVaga } from './FormularioVaga'
import { JanelaVaga } from './JanelaVaga'
import { Minhas } from './Minhas'
import { Procurar } from './Procurar'

type Aba = 'procurar' | 'minhas' | 'banda'

export function Vagas() {
  const { t } = usePreferencias()
  const { banda } = useBanda()
  const [busca, setBusca] = useSearchParams()
  const [criando, setCriando] = useState(false)
  const opcoes: [Aba, string][] = [
    ...(banda?.gestor ? [['banda', t.vagas.daBanda] as [Aba, string]] : []),
    ['procurar', t.vagas.procurar],
    ['minhas', t.vagas.minhas],
  ]
  const aba = opcoes.find(([valor]) => valor === busca.get('aba'))?.[0] ?? opcoes[0][0]
  const aberta = Number(busca.get('vaga'))
  const publicar = banda?.gestor && <button className={estiloBotao} onClick={() => setCriando(true)}><Plus size={20} /> {t.vagas.publicar}</button>

  return (
    <>
      <Titulo texto={t.vagas.titulo} descricao={t.vagas.sobre}>
        {publicar}
      </Titulo>
      <div className="mb-6 max-w-xl">
        <Escolha rotulo={t.vagas.titulo} atual={aba} opcoes={opcoes} aoEscolher={(valor) => setBusca({ aba: valor }, { replace: true })} />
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
