import { ArrowDownLeft, ArrowUpRight, Download, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { agora, chave, diaDe, somaDias } from '../agenda/datas'
import { api, tenta, type Lancamento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Arquivos } from '../componentes/Arquivos'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { CampoData } from '../componentes/DataHora'
import { estiloBotao } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Opcoes } from '../componentes/Formulario'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { baixaCsv, paraCampo, reais } from './dinheiro'
import { FormularioLancamento } from './FormularioLancamento'

type Periodo = 'mes' | 'passado' | 'ano' | 'tudo' | 'datas'

function limites(periodo: Periodo, hoje: string) {
  const [ano, mes] = [Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1]
  if (periodo === 'ano') return [`${ano}-01-01`, `${ano}-12-31`]
  if (periodo === 'tudo') return ['', '']
  const inicio = new Date(ano, periodo === 'passado' ? mes - 1 : mes, 1)
  return [chave(inicio), chave(somaDias(new Date(inicio.getFullYear(), inicio.getMonth() + 1, 1), -1))]
}

export function Caixa() {
  const { t, idioma } = usePreferencias()
  const { banda } = useBanda()
  const [hoje] = useState(() => diaDe(agora()))
  const [periodo, setPeriodo] = useState<Periodo>('mes')
  const [[de, ate], setDatas] = useState(() => limites('mes', hoje))
  const [categoria, setCategoria] = useState('todas')
  const [soPendentes, setSoPendentes] = useState(false)
  const [editando, setEditando] = useState<Lancamento | 'novo'>()
  const [excluindo, setExcluindo] = useState<Lancamento>()
  const filtro = new URLSearchParams({ ...(de && { de }), ...(ate && { ate }) })
  const { dados, falhou, recarrega } = useBusca<Lancamento[]>(banda ? `/financeiro/banda/${banda.banda.id}?${filtro}` : null)

  const categorias = [...new Set(dados?.map((l) => l.categoria))].sort((a, b) => a.localeCompare(b))
  // A categoria escolhida pode não existir no período novo
  const escolhida = categorias.includes(categoria) ? categoria : 'todas'
  const lista = dados?.filter((l) => (escolhida === 'todas' || l.categoria === escolhida) && (!soPendentes || l.status === 'PENDENTE'))
  const soma = (tipo: string, pendente: boolean) =>
    (lista ?? []).reduce((total, l) => (l.tipo === tipo && (l.status === 'PENDENTE') === pendente ? total + l.valor : total), 0)
  const [entrou, saiu] = [soma('RECEITA', false), soma('DESPESA', false)]
  const dia = (texto: string) => new Intl.DateTimeFormat(idioma, { dateStyle: 'short' }).format(new Date(`${texto}T12:00`))

  const lancar = <button className={estiloBotao} onClick={() => setEditando('novo')}><Plus size={20} /> {t.caixa.lancar}</button>

  const quadros: [string, number, string][] = [
    [t.caixa.saldo, entrou - saiu, 'col-span-2 bg-(--s2) text-(--i2)'],
    [t.painel.entrou, entrou, 'bg-aba *:last:text-entrada'],
    [t.caixa.saiu, saiu, 'bg-aba *:last:text-erro-tinta'],
    [t.caixa.aReceber, soma('RECEITA', true), 'bg-aba'],
    [t.caixa.aPagar, soma('DESPESA', true), 'bg-aba'],
  ]

  return (
    <>
      <Titulo texto={t.caixa.titulo} descricao={t.caixa.sobre}>
        {lancar}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {quadros.map(([nome, valor, estilo]) => (
          <section key={nome} className={`min-w-0 rounded-[28px] p-5 max-sm:px-4 ${estilo}`}>
            <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{nome}</h2>
            <strong className={`mt-2 block font-[850] tracking-tight ${estilo.startsWith('col') ? 'text-[clamp(1.75rem,4vw,2.5rem)] leading-none' : 'text-[clamp(0.8rem,4.2vw,1.25rem)] whitespace-nowrap lg:text-[clamp(0.95rem,1.45vw,1.25rem)]'}`}>
              {reais(valor, idioma)}
            </strong>
          </section>
        ))}
      </div>
      <div className="mb-6 grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_1fr_auto_auto]">
        <Opcoes
          rotulo={t.caixa.periodo}
          value={periodo}
          onChange={(e) => {
            const novo = e.target.value as Periodo
            setPeriodo(novo)
            if (novo !== 'datas') setDatas(limites(novo, hoje))
          }}
        >
          {Object.entries(t.caixa.periodos).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
        </Opcoes>
        <Opcoes rotulo={t.caixa.categoria} value={escolhida} onChange={(e) => setCategoria(e.target.value)}>
          <option value="todas">{t.repertorio.todas}</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </Opcoes>
        <button
          aria-pressed={soPendentes}
          className="min-h-13 rounded-2xl bg-aba px-5 font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
          onClick={() => setSoPendentes(!soPendentes)}
        >
          {t.caixa.soPendentes}
        </button>
        <button
          className="flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-aba px-5 font-bold disabled:opacity-50"
          disabled={!lista?.length}
          onClick={() =>
            baixaCsv(`${t.caixa.titulo.toLowerCase()}${de && `-${de}`}.csv`, t.caixa.colunas, lista!, idioma, (l) => [
              l.dataTransacao, t.caixa.tipos[l.tipo], l.descricao ?? '', l.categoria, paraCampo(l.valor, idioma), t.caixa.situacoes[l.status], l.evento ? (l.evento.titulo ?? t.agenda.tipos[l.evento.tipo]) : '',
            ])
          }
        >
          <Download size={18} /> CSV
        </button>
        {periodo === 'datas' && (
          <div className="col-span-full grid grid-cols-2 gap-3">
            <CampoData opcional rotulo={t.caixa.de} inicial={de} aoMudar={(dia) => setDatas([dia, ate])} />
            <CampoData opcional rotulo={t.agenda.ate} inicial={ate} min={de} aoMudar={(dia) => setDatas([de, dia])} />
          </div>
        )}
      </div>
      {!dados && !falhou && <Carregando className="" />}
      <ul className="grid grid-cols-1 gap-3">
        {lista?.map((l) => (
          <li key={l.id} className="surge rounded-[28px] bg-aba p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <span className={`grid size-11 shrink-0 place-items-center rounded-full ${l.tipo === 'RECEITA' ? 'bg-entrada text-fundo' : 'bg-erro text-erro-tinta'}`}>
                {l.tipo === 'RECEITA' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
              </span>
              <div className="min-w-0 flex-1">
                <b className="block truncate">{l.descricao || l.categoria}</b>
                <span className="block truncate text-[15px] text-suave">
                  {dia(l.dataTransacao)}{l.descricao && ` · ${l.categoria}`}
                  {l.evento && <> · <Link className="underline" to={`/agenda/${l.evento.id}`}>{l.evento.titulo ?? t.agenda.tipos[l.evento.tipo]}</Link></>}
                </span>
              </div>
              <div className="flex items-center gap-4 max-sm:order-1 max-sm:w-full max-sm:justify-between">
                <strong className={`text-lg font-[850] tracking-tight whitespace-nowrap ${l.tipo === 'RECEITA' ? 'text-entrada' : 'text-erro-tinta'}`}>
                  {l.tipo === 'RECEITA' ? '+' : '−'} {reais(l.valor, idioma)}
                </strong>
                <Situacao lancamento={l} />
              </div>
              <div className="flex max-sm:-mr-2">
                <BotaoIcone nome={t.agenda.editar} alvo={l.descricao || l.categoria} Icone={Pencil} aoClicar={() => setEditando(l)} />
                <BotaoIcone nome={t.agenda.excluir} alvo={l.descricao || l.categoria} Icone={Trash2} aoClicar={() => setExcluindo(l)} />
              </div>
            </div>
            <div className="mt-3 sm:ml-15"><Arquivos arquivos={l.arquivos} dono={l.id} comprovante /></div>
          </li>
        ))}
      </ul>
      {lista?.length === 0 && <Vazio Icone={Wallet} texto={dados?.length ? t.caixa.vazio : t.caixa.semNada}>{!dados?.length && lancar}</Vazio>}
      {editando && banda && <FormularioLancamento bandaId={banda.banda.id} lancamento={editando === 'novo' ? undefined : editando} aoFechar={() => setEditando(undefined)} />}
      {excluindo && (
        <Excluir
          nome={t.caixa.excluir}
          texto={`${excluindo.descricao || excluindo.categoria}, ${reais(excluindo.valor, idioma)}. ${t.caixa.excluirTexto}`}
          caminho={`/financeiro/${excluindo.id}`}
          aoFechar={() => setExcluindo(undefined)}
        />
      )}
    </>
  )
}

function Situacao({ lancamento: { id, status, tipo } }: { lancamento: Lancamento }) {
  const { t } = usePreferencias()
  const pendente = status === 'PENDENTE'
  const troca = async () => {
    await tenta(api('PUT', `/financeiro/${id}`, { status: pendente ? 'PAGO' : 'PENDENTE' }))
    void memoria.invalidateQueries()
  }
  return (
    <button
      className={`min-h-11 rounded-full px-4 text-[15px] font-bold transition-colors ${pendente ? 'bg-(--t-selo) text-(--t-selo-tinta)' : 'bg-fundo'}`}
      title={pendente ? t.caixa.marcarPago : t.caixa.marcarPendente}
      onClick={troca}
    >
      {pendente ? (tipo === 'RECEITA' ? t.caixa.aReceber : t.caixa.aPagar) : t.caixa.situacoes.PAGO}
    </button>
  )
}
