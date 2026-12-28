import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { Cartao } from '../agenda/Cartao'
import { agora, diaDe, diaPorExtenso, hora, nomeDoEvento } from '../agenda/datas'
import { ExcluirEvento, FormularioEvento } from '../agenda/FormularioEvento'
import { api, type Agenda, type Resposta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Confirma } from '../componentes/Confirma'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { Voltar } from '../componentes/Voltar'
import { usePreferencias } from '../preferencias/contexto'
import { Cache } from './Cache'
import { Proposta } from './Proposta'
import { Setlist } from './Setlist'

const RESPOSTAS: Resposta[] = ['VOU', 'TALVEZ', 'NAO_VOU']

export function Show() {
  const { t, idioma } = usePreferencias()
  const vai = useNavigate()
  const { id } = useParams()
  const [momento] = useState(agora)
  const [editando, setEditando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const { dados, falhou, sumiu, recarrega } = useBusca<Agenda>(`/eventos/${Number(id)}`)
  const evento = dados?.eventos[0]
  // Vem do botão do e-mail. Só vale depois de confirmar aqui: há programa que abre os links antes da pessoa
  const [busca, setBusca] = useSearchParams()
  const resposta = RESPOSTAS.find((r) => r === busca.get('resposta'))

  return (
    <>
      {evento ? <Titulo texto={nomeDoEvento(evento, t)} voltar={{ para: '/agenda', nome: t.agenda.titulo }} /> : <><title>{`${t.agenda.titulo} | Music Makers`}</title><Voltar para="/agenda" nome={t.agenda.titulo} /></>}
      {!evento && (
        <div className="mt-4">
          {sumiu ? <Vazio Icone={CalendarDays} texto={t.show.sumiu} /> : falhou && <Falha tentar={recarrega} />}
          {!dados && !falhou && <Carregando quantos={2} />}
        </div>
      )}
      {evento && (
        <>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[380px_1fr]">
            <div className="grid min-w-0 gap-6">
              <Cartao evento={evento} passou={evento.fim <= momento} podeEditar={dados.podeEditar} naPagina aoEditar={() => setEditando(true)} aoExcluir={() => setExcluindo(true)} />
              {evento.tipo === 'SHOW' && <Cache evento={evento} bandaId={evento.bandaId} />}
              {evento.tipo === 'SHOW' && <Proposta evento={evento} />}
            </div>
            <Setlist eventoId={evento.id} bandaId={evento.bandaId} eHoje={diaDe(evento.inicio) === diaDe(momento)} inicio={evento.inicio} nome={nomeDoEvento(evento, t)} />
          </div>
          {resposta && evento.fim > momento && (
            <Confirma
              titulo={t.agenda.confirmarResposta[resposta]}
              texto={`${nomeDoEvento(evento, t)}. ${diaPorExtenso(evento.inicio, idioma)}, ${hora(evento.inicio, idioma)}.`}
              botao={t.agenda.confirmar}
              enviar={async () => {
                await api('PUT', `/eventos/${evento.id}/presenca`, { resposta })
                await memoria.invalidateQueries()
              }}
              aoFechar={() => setBusca({}, { replace: true })}
            />
          )}
          {editando && <FormularioEvento bandaId={evento.bandaId} evento={evento} diaInicial={diaDe(evento.inicio)} aoFechar={() => setEditando(false)} />}
          {excluindo && <ExcluirEvento evento={evento} aoFechar={() => setExcluindo(false)} depois={() => void vai('/agenda', { replace: true })} />}
        </>
      )}
    </>
  )
}
