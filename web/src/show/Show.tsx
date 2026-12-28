import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Cartao } from '../agenda/Cartao'
import { agora, diaDe, nomeDoEvento } from '../agenda/datas'
import { ExcluirEvento, FormularioEvento } from '../agenda/FormularioEvento'
import type { Agenda } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { Voltar } from '../componentes/Voltar'
import { usePreferencias } from '../preferencias/contexto'
import { Cache } from './Cache'
import { Setlist } from './Setlist'

export function Show() {
  const { t } = usePreferencias()
  const vai = useNavigate()
  const { id } = useParams()
  const [momento] = useState(agora)
  const [editando, setEditando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const { dados, falhou, sumiu, recarrega } = useBusca<Agenda>(`/eventos/${Number(id)}`)
  const evento = dados?.eventos[0]

  return (
    <>
      {evento ? <Titulo texto={nomeDoEvento(evento, t)} voltar={{ para: '/agenda', nome: t.agenda.titulo }} /> : <Voltar para="/agenda" nome={t.agenda.titulo} />}
      {sumiu ? <div className="mt-4"><Vazio Icone={CalendarDays} texto={t.show.sumiu} /></div> : falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando quantos={2} />}
      {evento && (
        <>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[380px_1fr]">
            <div className="grid min-w-0 gap-6">
              <Cartao evento={evento} passou={evento.fim <= momento} podeEditar={dados.podeEditar} naPagina aoEditar={() => setEditando(true)} aoExcluir={() => setExcluindo(true)} />
              {evento.tipo === 'SHOW' && <Cache evento={evento} bandaId={evento.bandaId} />}
            </div>
            <Setlist eventoId={evento.id} bandaId={evento.bandaId} eHoje={diaDe(evento.inicio) === diaDe(momento)} inicio={evento.inicio} />
          </div>
          {editando && <FormularioEvento bandaId={evento.bandaId} evento={evento} diaInicial={diaDe(evento.inicio)} aoFechar={() => setEditando(false)} />}
          {excluindo && <ExcluirEvento evento={evento} aoFechar={() => setExcluindo(false)} depois={() => void vai('/agenda', { replace: true })} />}
        </>
      )}
    </>
  )
}
