import { Plus } from 'lucide-react'
import { useState } from 'react'
import { api, ErroApi, type Conflito, type Evento, type Pendencias } from '../api/cliente'
import { buscaSeMudou, memoria, useBusca } from '../api/useBusca'
import { reais } from '../caixa/dinheiro'
import { CampoData, CampoHora } from '../componentes/DataHora'
import { Escolha } from '../componentes/Escolha'
import { estiloEscolha, estiloLeve } from '../componentes/estilos'
import { Campo, Formulario, Marca, Texto } from '../componentes/Formulario'
import { Opcoes } from '../componentes/Opcoes'
import { Carregando } from '../componentes/Carregando'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { chave, diaDoAno, somaDias } from './datas'
import { datasDe, regraEscrita, REPETE_ATE, type Repeticao } from './repete'

type Props = { bandaId: number; evento?: Evento; diaInicial: string; ultimo?: Evento; aoFechar: () => void }

export function FormularioEvento({ bandaId, evento, diaInicial, ultimo, aoFechar }: Props) {
  const { t, idioma } = usePreferencias()
  // Compromisso novo já vem com a hora e o lugar do último ensaio
  const base = evento ?? ultimo
  const [mais, setMais] = useState(evento !== undefined)
  const [dia, setDia] = useState(diaInicial)
  const [comeca, setComeca] = useState(base?.inicio.slice(11, 16) ?? '19:00')
  const [termina, setTermina] = useState(base?.fim.slice(11, 16) ?? '21:00')
  const [tipo, setTipo] = useState(evento?.tipo ?? 'ENSAIO')
  const [chegada, setChegada] = useState(evento?.chegada?.slice(0, 5) ?? '')
  const [passagem, setPassagem] = useState(evento?.passagem?.slice(0, 5) ?? '')
  const [repete, setRepete] = useState<keyof typeof t.agenda.repeteOpcoes>('nao')
  // A página atualiza sozinha por trás; vale a versão que preencheu os campos
  const [versao] = useState(evento?.versao)
  const [ateEscolhido, setAte] = useState<string>()
  const [semanas, setSemanas] = useState('1')
  const [diasEscolhidos, setDias] = useState<number[]>()
  const [peloDia, setPeloDia] = useState(true)

  const daSemana = new Date(`${dia}T12:00`).getDay()
  const dias = diasEscolhidos ?? [daSemana]
  const daqui = (quantos: number) => chave(somaDias(new Date(`${dia}T12:00`), quantos))
  const limite = daqui(REPETE_ATE)
  const ate = !ateEscolhido ? daqui(90) : ateEscolhido > limite ? limite : ateEscolhido
  const regras: Record<Exclude<typeof repete, 'nao'>, Repeticao> = {
    semana: { cada: 'semana', semanas: 1, dias: [daSemana] },
    quinzena: { cada: 'semana', semanas: 2, dias: [daSemana] },
    mes: { cada: 'mes', peloDia },
    outra: { cada: 'semana', semanas: Number(semanas), dias },
  }
  const regra = repete === 'nao' ? undefined : regras[repete]
  const datas = regra && datasDe(dia, ate, regra)

  const viraODia = termina <= comeca
  const inicio = `${dia}T${comeca}`
  const fim = `${viraODia ? chave(somaDias(new Date(`${dia}T12:00`), 1)) : dia}T${termina}`
  const { dados: conflito } = useBusca<Conflito>(
    `/eventos/banda/${bandaId}/conflitos?inicio=${inicio}&fim=${fim}${evento ? `&ignorar=${evento.id}` : ''}`,
  )

  const salva = async ({ titulo, local, descricao, avisar, publico, alcance }: Record<string, string>) => {
    const corpo = { tipo, titulo, inicio, fim, local, descricao, chegada: chegada || null, passagem: passagem || null, avisar: Boolean(avisar), publico: Boolean(publico) }
    if (datas?.length === 0) throw new ErroApi(0, t.agenda.semDatas)
    if (evento) await api('PUT', `/eventos/${evento.id}?alcance=${alcance ?? 'UM'}`, { ...corpo, versao }).catch(buscaSeMudou)
    else await api('POST', `/eventos/banda/${bandaId}`, { ...corpo, datas })
    void memoria.invalidateQueries()
    aoFechar()
  }

  return (
    <Janela larga titulo={evento ? t.agenda.editar : t.agenda.novo} aoFechar={aoFechar}>
      <Formulario duas botao={t.agenda.salvar} enviar={salva}>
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
          <div role="status" className="grid gap-1 rounded-lg bg-(--t-selo) px-4 py-3 text-(--t-selo-tinta)">
            {conflito.mesmaBanda && <p>{t.agenda.mesmaBanda}</p>}
            {conflito.ocupados.length > 0 && <p>{t.agenda.ocupados} {conflito.ocupados.join(', ')}.</p>}
          </div>
        )}
        {tipo === 'SHOW' && (
          <div className="grid grid-cols-2 gap-3">
            <CampoHora opcional rotulo={t.agenda.chegada} valor={chegada} aoMudar={setChegada} />
            <CampoHora opcional rotulo={t.agenda.passagem} valor={passagem} aoMudar={setPassagem} />
          </div>
        )}
        <Campo rotulo={t.agenda.local} name="local" required={false} maxLength={255} defaultValue={base?.local ?? ''} />
        <div className="grid gap-4 md:contents" hidden={!mais}>
          <Texto rotulo={t.agenda.observacao} name="descricao" maxLength={2000} defaultValue={evento?.descricao ?? ''} />
          {!evento && (
            <Opcoes rotulo={t.agenda.repete} valor={repete} aoMudar={(v) => setRepete(v as typeof repete)} itens={Object.entries(t.agenda.repeteOpcoes).map(([valor, nome]) => ({ valor, nome }))} />
          )}
          {repete === 'mes' && <Opcoes rotulo={t.agenda.quando} valor={peloDia ? 'dia' : 'semana'} aoMudar={(v) => setPeloDia(v === 'dia')} itens={[true, false].map((pelo) => ({ valor: pelo ? 'dia' : 'semana', nome: regraEscrita(dia, { cada: 'mes', peloDia: pelo }, idioma) }))} />}
          {repete === 'outra' && (
            <>
              <DiasDaSemana dias={dias} aoMudar={setDias} />
              <Opcoes rotulo={t.agenda.aCada} valor={semanas} aoMudar={setSemanas} itens={t.agenda.semanas.map((nome, i) => ({ valor: String(i + 1), nome }))} />
            </>
          )}
          {regra && <CampoData key={ate} rotulo={t.agenda.ate} min={dia} max={limite} inicial={ate} aoMudar={setAte} />}
          {regra && datas && <p role="status" className="text-[15px] font-semibold">{datas.length ? `${regraEscrita(dia, regra, idioma)} ${t.agenda.ateDia} ${diaDoAno(ate, idioma)}, ${datas.length} ${datas.length === 1 ? t.agenda.data : t.agenda.datas}.` : t.agenda.semDatas}</p>}
        </div>
        {!mais && <button type="button" className={`${estiloLeve} justify-self-start bg-aba`} onClick={() => setMais(true)}><Plus size={18} /> {t.agenda.maisOpcoes}</button>}
        {evento?.repete && <Alcance />}
        {evento && <p className="text-[15px] text-suave">{t.agenda.mudaResposta}</p>}
        {tipo === 'SHOW' && <Marca rotulo={t.agenda.publico} name="publico" defaultChecked={evento?.publico} />}
        <Avisar sempre={!evento} />
      </Formulario>
    </Janela>
  )
}

function DiasDaSemana({ dias, aoMudar }: { dias: number[]; aoMudar: (dias: number[]) => void }) {
  const { t, idioma } = usePreferencias()
  const nome = (dia: number, weekday: 'narrow' | 'long') => new Intl.DateTimeFormat(idioma, { weekday }).format(new Date(2023, 0, dia + 1))
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t.agenda.dias}</legend>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 7 }, (_, dia) => (
          <button key={dia} type="button" className={`${estiloEscolha} !px-0`} aria-pressed={dias.includes(dia)} aria-label={nome(dia, 'long')} onClick={() => aoMudar(dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia])}>{nome(dia, 'narrow')}</button>
        ))}
      </div>
    </fieldset>
  )
}

// O aviso no app sai sempre. O e-mail, só se marcar
export function Avisar({ sempre }: { sempre: boolean }) {
  const { t } = usePreferencias()
  return (
    <div>
      <Marca rotulo={t.agenda.avisar} name="avisar" defaultChecked />
      {sempre && <p className="text-[15px] text-suave">{t.agenda.avisoSempre}</p>}
    </div>
  )
}

export function ExcluirEvento({ evento, aoFechar, depois }: { evento: Evento; aoFechar: () => void; depois?: () => void }) {
  const { t } = usePreferencias()
  const [alcance, setAlcance] = useState('UM')
  const { dados: pendencias, falhou } = useBusca<Pendencias>(`/eventos/${evento.id}/pendencias?alcance=${alcance}`)
  const solto = pendencias && (pendencias.aReceber > 0 || pendencias.aPagar > 0 || pendencias.negociacao)
  return (
    <Janela titulo={t.agenda.excluirTitulo} aoFechar={aoFechar}>
      <p className="mb-5">{t.agenda.excluirTexto}</p>
      <Formulario
        perigo
        botao={t.agenda.excluir}
        desligado={!pendencias && !falhou}
        enviar={async ({ avisar, cancelar }) => {
          await api('DELETE', `/eventos/${evento.id}?alcance=${alcance}&avisar=${Boolean(avisar)}&cancelar=${Boolean(cancelar)}`)
          aoFechar()
          depois?.()
          void memoria.invalidateQueries()
        }}
      >
        {evento.repete && <Alcance valor={alcance} aoMudar={setAlcance} />}
        {/* Show costuma ter cachê a acertar: guarda o lugar */}
        {evento.tipo === 'SHOW' && !pendencias && !falhou && <Carregando quantos={1} className="*:!h-24" />}
        {solto && (
          <div>
            <Marca rotulo={t.agenda.cancelarPendente} name="cancelar" defaultChecked />
            <ListaPendencias pendencias={pendencias} />
          </div>
        )}
        <Avisar sempre />
      </Formulario>
    </Janela>
  )
}

// O que sai junto com o show
export function ListaPendencias({ pendencias: { aReceber, aPagar, negociacao } }: { pendencias: Pendencias }) {
  const { t, idioma } = usePreferencias()
  return (
    <>
      <ul className="list-disc pl-5">
        {aReceber > 0 && <li>{reais(aReceber, idioma)} {t.agenda.aReceber}</li>}
        {aPagar > 0 && <li>{reais(aPagar, idioma)} {t.agenda.aPagar}</li>}
        {negociacao && <li>{t.agenda.negociacaoCai}</li>}
      </ul>
      {(aReceber > 0 || aPagar > 0) && <p className="mt-1 text-[15px] text-suave">{t.agenda.pagoFica}</p>}
    </>
  )
}

function Alcance(props: { valor?: string; aoMudar?: (valor: string) => void }) {
  const { t } = usePreferencias()
  return <Opcoes rotulo={t.agenda.alcance} name="alcance" inicial="UM" {...props} itens={[{ valor: 'UM', nome: t.agenda.soEste }, { valor: 'SEGUINTES', nome: t.agenda.seguintes }]} />
}
