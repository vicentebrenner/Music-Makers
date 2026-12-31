import { useState } from 'react'
import { agora, diaDe } from '../agenda/datas'
import { api, type Lancamento } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { CampoData } from '../componentes/DataHora'
import { Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { reais } from './dinheiro'
import { nomeDo } from './somas'

// O dinheiro entra no mês em que foi pago, e não no que estava combinado
export function Acerta({ lancamento, aoFechar }: { lancamento: Lancamento; aoFechar: () => void }) {
  const { t, idioma } = usePreferencias()
  const [hoje] = useState(() => diaDe(agora()))
  const receita = lancamento.tipo === 'RECEITA'
  return (
    <Janela titulo={receita ? t.caixa.recebi : t.caixa.paguei} aoFechar={aoFechar}>
      <Formulario
        botao={t.agenda.salvar}
        enviar={async ({ dataTransacao }) => {
          await api('PUT', `/financeiro/${lancamento.id}`, { status: 'PAGO', dataTransacao })
          void memoria.invalidateQueries()
          aoFechar()
        }}
      >
        <p className="wrap-anywhere">{nomeDo(lancamento)}, <b className="whitespace-nowrap">{reais(lancamento.valor, idioma)}</b></p>
        <CampoData rotulo={receita ? t.caixa.quandoRecebeu : t.caixa.quandoPagou} name="dataTransacao" inicial={hoje} />
      </Formulario>
    </Janela>
  )
}
