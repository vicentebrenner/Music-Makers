import { Plus } from 'lucide-react'
import { useState } from 'react'
import { api, type Conflito, type Evento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { CampoData, CampoHora } from '../componentes/DataHora'
import { Escolha } from '../componentes/Escolha'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario, Marca, Opcoes, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { chave, somaDias } from './datas'

type Props = { bandaId: number; evento?: Evento; diaInicial: string; ultimo?: Evento; aoFechar: () => void }

export function FormularioEvento({ bandaId, evento, diaInicial, ultimo, aoFechar }: Props) {
  const { t } = usePreferencias()
  // Compromisso novo já vem com a hora e o lugar do último ensaio
  const base = evento ?? ultimo
  const [mais, setMais] = useState(evento !== undefined)
  const [dia, setDia] = useState(diaInicial)
  const [comeca, setComeca] = useState(base?.inicio.slice(11, 16) ?? '19:00')
  const [termina, setTermina] = useState(base?.fim.slice(11, 16) ?? '21:00')
  const [tipo, setTipo] = useState(evento?.tipo ?? 'ENSAIO')
  const [repete, setRepete] = useState('0')

  const viraODia = termina <= comeca
  const inicio = `${dia}T${comeca}`
  const fim = `${viraODia ? chave(somaDias(new Date(`${dia}T12:00`), 1)) : dia}T${termina}`
  const { dados: conflito } = useBusca<Conflito>(
    `/eventos/banda/${bandaId}/conflitos?inicio=${inicio}&fim=${fim}${evento ? `&ignorar=${evento.id}` : ''}`,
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
        <Escolha rotulo={t.agenda.tipo} atual={tipo} opcoes={Object.entries(t.agenda.tipos) as [Evento['tipo'], string][]} aoEscolher={setTipo} />
        {/* Escondido, o campo continua no formulário e não perde o que foi escrito */}
        <div hidden={tipo === 'ENSAIO' && !mais}>
          <Campo rotulo={t.agenda.nome} name="titulo" required={false} maxLength={255} defaultValue={evento?.titulo ?? ''} />
        </div>
        <CampoData rotulo={t.agenda.dia} inicial={dia} aoMudar={setDia} />
        <div className="grid grid-cols-2 gap-3">
          <CampoHora rotulo={t.agenda.comeca} valor={comeca} aoMudar={setComeca} />
          <CampoHora rotulo={t.agenda.termina} valor={termina} aoMudar={setTermina} />
        </div>
        {viraODia && <p className="text-[15px] text-suave">{t.agenda.diaSeguinte}</p>}
        {conflito && (conflito.mesmaBanda || conflito.ocupados.length > 0) && (
          <div role="status" className="grid gap-1 rounded-2xl bg-(--t-selo) px-4 py-3 text-(--t-selo-tinta)">
            {conflito.mesmaBanda && <p>{t.agenda.mesmaBanda}</p>}
            {conflito.ocupados.length > 0 && <p>{t.agenda.ocupados} {conflito.ocupados.join(', ')}.</p>}
          </div>
        )}
        <Campo rotulo={t.agenda.local} name="local" required={false} maxLength={255} defaultValue={base?.local ?? ''} />
        <div className="grid gap-4" hidden={!mais}>
          <Texto rotulo={t.agenda.observacao} name="descricao" maxLength={2000} defaultValue={evento?.descricao ?? ''} />
          {!evento && (
            <Opcoes rotulo={t.agenda.repete} value={repete} onChange={(e) => setRepete(e.target.value)}>
              {t.agenda.repeteOpcoes.map((nome, i) => (
                <option key={nome} value={i}>{nome}</option>
              ))}
            </Opcoes>
          )}
          {repete !== '0' && <CampoData rotulo={t.agenda.ate} name="repeteAte" min={dia} inicial={chave(somaDias(new Date(`${dia}T12:00`), 90))} />}
        </div>
        {!mais && <button type="button" className={`${estiloLeve} justify-self-start bg-aba`} onClick={() => setMais(true)}><Plus size={18} /> {t.agenda.maisOpcoes}</button>}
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
        perigo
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
