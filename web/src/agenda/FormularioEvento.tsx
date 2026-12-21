import { useState } from 'react'
import { api, type Conflito, type Evento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Campo, Formulario, Marca, Opcoes, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { chave, somaDias } from './datas'

type Props = { bandaId: number; evento?: Evento; diaInicial: string; aoFechar: () => void }

export function FormularioEvento({ bandaId, evento, diaInicial, aoFechar }: Props) {
  const { t } = usePreferencias()
  const [dia, setDia] = useState(diaInicial)
  const [comeca, setComeca] = useState(evento?.inicio.slice(11, 16) ?? '19:00')
  const [termina, setTermina] = useState(evento?.fim.slice(11, 16) ?? '21:00')
  const [tipo, setTipo] = useState(evento?.tipo ?? 'ENSAIO')
  const [repete, setRepete] = useState('0')

  const completo = dia !== '' && comeca !== '' && termina !== ''
  const viraODia = completo && termina <= comeca
  const inicio = `${dia}T${comeca}`
  const fim = completo ? `${viraODia ? chave(somaDias(new Date(`${dia}T12:00`), 1)) : dia}T${termina}` : ''
  const { dados: conflito } = useBusca<Conflito>(
    completo ? `/eventos/banda/${bandaId}/conflitos?inicio=${inicio}&fim=${fim}${evento ? `&ignorar=${evento.id}` : ''}` : null,
  )

  const salva = async ({ titulo, local, descricao, repeteAte, avisar, publico, alcance }: Record<string, string>) => {
    const corpo = { tipo, titulo, inicio, fim, local, descricao, avisar: Boolean(avisar), publico: Boolean(publico) }
    if (evento) await api('PUT', `/eventos/${evento.id}?alcance=${alcance ?? 'UM'}`, corpo)
    else await api('POST', `/eventos/banda/${bandaId}`, repete === '0' ? corpo : { ...corpo, repeteSemanas: Number(repete), repeteAte })
    void memoria.invalidateQueries()
    aoFechar()
  }

  return (
    <Janela titulo={evento ? t.agenda.editar : t.agenda.novo} aoFechar={aoFechar}>
      <Formulario botao={t.agenda.salvar} enviar={salva}>
        <Opcoes rotulo={t.agenda.tipo} name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as Evento['tipo'])}>
          {Object.entries(t.agenda.tipos).map(([valor, nome]) => (
            <option key={valor} value={valor}>{nome}</option>
          ))}
        </Opcoes>
        <Campo rotulo={t.agenda.nome} name="titulo" required={false} maxLength={255} defaultValue={evento?.titulo ?? ''} />
        <Campo rotulo={t.agenda.dia} name="dia" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo={t.agenda.comeca} name="comeca" type="time" value={comeca} onChange={(e) => setComeca(e.target.value)} />
          <Campo rotulo={t.agenda.termina} name="termina" type="time" value={termina} onChange={(e) => setTermina(e.target.value)} />
        </div>
        {viraODia && <p className="text-[15px] text-suave">{t.agenda.diaSeguinte}</p>}
        {conflito && (conflito.mesmaBanda || conflito.ocupados.length > 0) && (
          <div role="status" className="grid gap-1 rounded-2xl bg-(--t-selo) px-4 py-3 text-(--t-selo-tinta)">
            {conflito.mesmaBanda && <p>{t.agenda.mesmaBanda}</p>}
            {conflito.ocupados.length > 0 && <p>{t.agenda.ocupados} {conflito.ocupados.join(', ')}.</p>}
          </div>
        )}
        <Campo rotulo={t.agenda.local} name="local" required={false} maxLength={255} defaultValue={evento?.local ?? ''} />
        <Texto rotulo={t.agenda.observacao} name="descricao" maxLength={2000} defaultValue={evento?.descricao ?? ''} />
        {!evento && (
          <Opcoes rotulo={t.agenda.repete} value={repete} onChange={(e) => setRepete(e.target.value)}>
            {t.agenda.repeteOpcoes.map((nome, i) => (
              <option key={nome} value={i}>{nome}</option>
            ))}
          </Opcoes>
        )}
        {repete !== '0' && <Campo rotulo={t.agenda.ate} name="repeteAte" type="date" />}
        {evento?.repete && <Alcance />}
        {evento && <p className="text-[15px] text-suave">{t.agenda.mudaResposta}</p>}
        {tipo === 'SHOW' && <Marca rotulo={t.agenda.publico} name="publico" defaultChecked={evento?.publico} />}
        <Marca rotulo={t.agenda.avisar} name="avisar" defaultChecked />
      </Formulario>
    </Janela>
  )
}

export function ExcluirEvento({ evento, aoFechar, depois }: { evento: Evento; aoFechar: () => void; depois?: () => void }) {
  const { t } = usePreferencias()
  return (
    <Janela titulo={t.agenda.excluirTitulo} aoFechar={aoFechar}>
      <p className="mb-5">{t.agenda.excluirTexto}</p>
      <Formulario
        botao={t.agenda.excluir}
        enviar={async ({ alcance, avisar }) => {
          await api('DELETE', `/eventos/${evento.id}?alcance=${alcance ?? 'UM'}&avisar=${Boolean(avisar)}`)
          aoFechar()
          depois?.()
          void memoria.invalidateQueries()
        }}
      >
        {evento.repete && <Alcance />}
        <Marca rotulo={t.agenda.avisar} name="avisar" defaultChecked />
      </Formulario>
    </Janela>
  )
}

function Alcance() {
  const { t } = usePreferencias()
  return (
    <Opcoes rotulo={t.agenda.alcance} name="alcance" defaultValue="UM">
      <option value="UM">{t.agenda.soEste}</option>
      <option value="SEGUINTES">{t.agenda.seguintes}</option>
    </Opcoes>
  )
}
