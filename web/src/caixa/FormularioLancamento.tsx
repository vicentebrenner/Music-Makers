import { useState } from 'react'
import { agora, chave, diaDe, diaPorExtenso, nomeDoEvento, somaDias } from '../agenda/datas'
import { api, ErroApi, type Agenda, type Lancamento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { CampoData } from '../componentes/DataHora'
import { Escolha } from '../componentes/Escolha'
import { Campo, Formulario, Marca, Opcoes } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { leValor, paraCampo } from './dinheiro'

type Props = { bandaId: number; lancamento?: Lancamento; evento?: Lancamento['evento']; aoFechar: () => void }

export function FormularioLancamento({ bandaId, lancamento, evento = lancamento?.evento, aoFechar }: Props) {
  const { t, idioma } = usePreferencias()
  const [tipo, setTipo] = useState(lancamento?.tipo ?? 'RECEITA')
  const [hoje] = useState(() => diaDe(agora()))
  const perto = (dias: number) => chave(somaDias(new Date(`${hoje}T12:00`), dias))
  const { dados } = useBusca<Agenda>(`/eventos/banda/${bandaId}?de=${perto(-180)}&ate=${perto(180)}`)
  const shows = (dados?.eventos ?? []).filter((e) => e.tipo === 'SHOW' && e.id !== evento?.id)
  const nome = (e: NonNullable<Props['evento']>) => `${nomeDoEvento(e, t)}, ${diaPorExtenso(e.inicio, idioma)}`

  return (
    <Janela titulo={lancamento ? t.agenda.editar : t.caixa.lancar} aoFechar={aoFechar}>
      <Formulario
        botao={t.agenda.salvar}
        enviar={async ({ valor, pendente, eventoId, ...dados }) => {
          const numero = leValor(valor)
          if (!(numero > 0)) throw new ErroApi(0, t.caixa.valorErrado)
          const corpo = { ...dados, tipo, valor: numero, status: pendente ? 'PENDENTE' : 'PAGO', eventoId: Number(eventoId) }
          await (lancamento ? api('PUT', `/financeiro/${lancamento.id}`, corpo) : api('POST', `/financeiro/banda/${bandaId}`, corpo))
          void memoria.invalidateQueries()
          aoFechar()
        }}
      >
        <Escolha rotulo={t.agenda.tipo} atual={tipo} opcoes={[['RECEITA', t.caixa.tipos.RECEITA], ['DESPESA', t.caixa.tipos.DESPESA]]} aoEscolher={setTipo} />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo={t.caixa.valor} name="valor" inputMode="decimal" maxLength={16} placeholder={paraCampo(0, idioma)} defaultValue={lancamento && paraCampo(lancamento.valor, idioma)} />
          <CampoData rotulo={t.agenda.dia} name="dataTransacao" inicial={lancamento?.dataTransacao ?? (evento ? diaDe(evento.inicio) : hoje)} />
        </div>
        <Campo rotulo={t.caixa.descricao} name="descricao" required={false} maxLength={255} defaultValue={lancamento?.descricao ?? ''} />
        <Campo rotulo={t.caixa.categoria} name="categoria" list="categorias" maxLength={100} autoComplete="off" defaultValue={lancamento?.categoria ?? (evento ? t.caixa.categorias[0] : '')} />
        <datalist id="categorias">
          {t.caixa.categorias.map((c) => <option key={c} value={c} />)}
        </datalist>
        <Opcoes rotulo={t.caixa.show} name="eventoId" defaultValue={evento?.id ?? 0}>
          <option value={0}>{t.caixa.nenhum}</option>
          {evento && <option value={evento.id}>{nome(evento)}</option>}
          {shows.map((e) => <option key={e.id} value={e.id}>{nome(e)}</option>)}
        </Opcoes>
        <Marca rotulo={tipo === 'RECEITA' ? t.caixa.faltaReceber : t.caixa.faltaPagar} name="pendente" defaultChecked={lancamento?.status === 'PENDENTE'} />
      </Formulario>
    </Janela>
  )
}
