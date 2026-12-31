import { useState } from 'react'
import { Avisar, ListaPendencias } from '../agenda/FormularioEvento'
import { api, type Negociacao, type Pendencias } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Formulario, Marca } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Opcoes } from '../componentes/Opcoes'
import { usePreferencias } from '../preferencias/contexto'
import { MOTIVOS } from './etapas'

// Pede o motivo. Se o show já está na agenda, oferece excluir junto
export function NaoFechou({ negociacao: n, aoFechar }: { negociacao: Negociacao; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { pode } = useBanda()
  const show = pode('agenda') ? n.eventoId : null
  const [excluir, setExcluir] = useState(true)
  const { dados: pendencias } = useBusca<Pendencias>(show === null ? null : `/eventos/${show}/pendencias`)

  return (
    <Janela titulo={t.negociacoes.etapas.PERDIDA} aoFechar={aoFechar}>
      <Formulario
        botao={t.agenda.salvar}
        enviar={async ({ motivo, avisar }) => {
          await api('PUT', `/negociacoes/${n.id}/etapa`, { etapa: 'PERDIDA', motivo })
          if (show && excluir) await api('DELETE', `/eventos/${show}?avisar=${Boolean(avisar)}&cancelar=true`)
          void memoria.invalidateQueries()
          aoFechar()
        }}
      >
        <Opcoes rotulo={t.negociacoes.porque} name="motivo" itens={MOTIVOS.map((valor) => ({ valor, nome: t.negociacoes.motivos[valor] }))} />
        {show && <Marca rotulo={t.negociacoes.excluirShow} checked={excluir} onChange={(e) => setExcluir(e.target.checked)} />}
        {show && excluir && pendencias && (pendencias.aReceber > 0 || pendencias.aPagar > 0) && <div><p>{t.negociacoes.saiJunto}</p><ListaPendencias pendencias={{ ...pendencias, negociacao: false }} /></div>}
        {show && excluir && <Avisar sempre />}
      </Formulario>
    </Janela>
  )
}
