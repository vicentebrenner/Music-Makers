import { ArrowDownLeft, ArrowUp, ArrowUpRight, Check, Download, FileText, Paperclip, Pencil, Plus, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { agora, diaDe, diaDoAno, diaPorExtenso } from '../agenda/datas'
import { api, tenta, type Lancamento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useNovo } from '../api/useNovo'
import { useBanda } from '../banda/contexto'
import { Anexos } from '../componentes/Arquivos'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { CampoData } from '../componentes/DataHora'
import { estiloBotao, estiloContorno, estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Opcoes } from '../componentes/Opcoes'
import { Palco } from '../componentes/Palco'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { corDoPapel } from '../preferencias/useCor'
import { JanelaProposta } from '../show/Proposta'
import { Acerta } from './Acerta'
import { Categorias } from './Categorias'
import { baixa, reais } from './dinheiro'
import { categoriaNoIdioma } from './cores'
import { FormularioLancamento } from './FormularioLancamento'
import { Grafico } from './Grafico'
import { doMes, mesDo, nomeDoPeriodo, seisMeses } from './meses'
import { Pessoas } from './Pessoas'
import { gastosPorCategoria, nomeDo, pagoPorPessoa, situacaoDe, somas } from './somas'
import { useEscondido } from './useEscondido'

type Periodo = 'mes' | 'passado' | 'ano' | 'tudo' | 'datas'
type Situacoes = 'todas' | 'pagas' | 'pendentes'

function limites(periodo: Periodo, hoje: string) {
  const [ano, mes] = [Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 1]
  if (periodo === 'ano') return [`${ano}-01-01`, `${ano}-12-31`]
  if (periodo === 'tudo') return ['', '']
  return doMes(new Date(ano, periodo === 'passado' ? mes - 1 : mes, 1))
}

const paga = async ({ id, status }: Lancamento) => {
  await tenta(api('PUT', `/financeiro/${id}`, { status: status === 'PENDENTE' ? 'PAGO' : 'PENDENTE' }))
  void memoria.invalidateQueries()
}

export function Caixa() {
  const { t, idioma } = usePreferencias()
  const { banda } = useBanda()
  const [hoje] = useState(() => diaDe(agora()))
  const { escondido, esconde, olho } = useEscondido()
  // Do início, o que está atrasado pode ser de qualquer mês
  const veioAcertar = useSearchParams()[0].has('pendentes')
  const comeco = veioAcertar ? 'tudo' : 'mes'
  const [periodo, setPeriodo] = useState<Periodo>(comeco)
  const [[de, ate], setDatas] = useState(() => limites(comeco, hoje))
  const [categoria, setCategoria] = useState('todas')
  // O que falta acertar já aparece em cima
  const [situacao, setSituacao] = useState<Situacoes>('pagas')
  const [baixando, setBaixando] = useState(false)
  const [propondo, setPropondo] = useState(false)
  const [editando, setEditando] = useState<Lancamento | 'novo'>()
  const [excluindo, setExcluindo] = useState<Lancamento>()
  const [acertando, setAcertando] = useState<Lancamento>()
  // Combinado para hoje, não há o que perguntar
  const acerta = (l: Lancamento) => (l.status === 'PENDENTE' && l.dataTransacao !== hoje ? setAcertando(l) : void paga(l))
  const [novo, fechaNovo] = useNovo()
  const filtro = new URLSearchParams({ ...(de && { de }), ...(ate && { ate }) })
  const { dados: brutos, falhou, recarrega, trocando } = useBusca<Lancamento[]>(banda ? `/financeiro/banda/${banda.banda.id}?${filtro}` : null, true)
  const dados = brutos?.map((l) => ({ ...l, categoria: categoriaNoIdioma(l.categoria, idioma) }))
  const { dados: porMes, falhou: semMeses } = useBusca<{ mes: string; entrou: number; saiu: number }[]>(banda ? `/financeiro/banda/${banda.banda.id}/meses` : null)
  const acertar = useRef<HTMLElement>(null)
  // Os números e o gráfico entram juntos: um de cada vez, a tela pularia
  const chegou = Boolean(dados && (porMes || semMeses))
  useEffect(() => {
    if (chegou && veioAcertar) acertar.current?.scrollIntoView()
  }, [chegou, veioAcertar])

  const categorias = [...new Set(dados?.map((l) => l.categoria))].sort((a, b) => a.localeCompare(b))
  // A categoria escolhida pode não existir no período novo
  const escolhida = categorias.includes(categoria) ? categoria : 'todas'
  const lista = dados?.filter((l) => (escolhida === 'todas' || l.categoria === escolhida) && (situacao === 'todas' || (l.status === 'PENDENTE') === (situacao === 'pendentes')))
  const pendentes = dados?.filter((l) => l.status === 'PENDENTE') ?? []
  // O resumo é do período inteiro: filtrar a lista não muda o saldo
  const { entrou, saiu, aReceber, aPagar } = somas(dados ?? [])
  const nome = nomeDoPeriodo(de, ate, hoje, idioma, t)
  const meses = porMes && seisMeses(hoje, porMes)
  const escolhido = mesDo(de, ate)
  // Mês contra mês. Sem o anterior no gráfico, não há com o que comparar
  const antes = meses?.[meses.findIndex((m) => m.chave === escolhido) - 1]
  const diferenca = antes && dados && (antes.entrou || antes.saiu) ? entrou - saiu - (antes.entrou - antes.saiu) : 0
  const dias = new Map<string, Lancamento[]>()
  for (const l of lista ?? []) dias.set(l.dataTransacao, [...(dias.get(l.dataTransacao) ?? []), l])
  const gastos = gastosPorCategoria(dados ?? [])
  const pessoas = pagoPorPessoa(dados ?? [])

  const lancar = <button className={`${estiloBotao} !px-3 max-[359px]:!px-2 sm:!px-5`} onClick={() => setEditando('novo')}><Plus size={20} /> {t.caixa.lancar}</button>
  const baixar = async () => {
    setBaixando(true)
    const periodo = nome || t.caixa.periodos.tudo
    // A biblioteca da planilha só vem quando alguém baixa
    await tenta(import('./planilha')
      .then(({ fazPlanilha }) => fazPlanilha(dados!, { banda: banda!.banda.nome, periodo, cor: corDoPapel(banda!.banda.cor), t }))
      .then((arquivo) => baixa(`${t.caixa.titulo} - ${banda!.banda.nome} - ${periodo}.xlsx`, arquivo)))
    setBaixando(false)
  }

  const numeros = [
    [t.painel.entrou, entrou, TrendingUp, 'text-entrada'],
    [t.caixa.saiu, saiu, TrendingDown, 'text-erro-tinta'],
    [t.caixa.aReceber, aReceber, ArrowDownLeft, ''],
    [t.caixa.aPagar, aPagar, ArrowUpRight, ''],
  ] as const

  const campoPeriodo = (
    <Opcoes
      rotulo={t.caixa.periodo}
      valor={periodo}
      aoMudar={(outro) => {
        setPeriodo(outro as Periodo)
        if (outro !== 'datas') setDatas(limites(outro as Periodo, hoje))
      }}
      itens={Object.entries(t.caixa.periodos).map(([valor, nome]) => ({ valor, nome }))}
    />
  )
  return (
    <>
      <Titulo texto={t.caixa.titulo}>
        <div className="flex gap-1.5 max-sm:w-full max-sm:*:last:flex-1 max-sm:*:last:justify-center">
          <button className={`${estiloContorno} !px-3.5 sm:!px-4 disabled:opacity-50`} title={t.caixa.baixar} disabled={!dados?.length || trocando || baixando} onClick={() => void baixar()}>
            <Download size={18} className="shrink-0" /> <span className="max-lg:sr-only">{t.caixa.baixar}</span>
          </button>
          <button className={`${estiloContorno} !px-3.5 sm:!px-4`} title={t.proposta.abrir} onClick={() => setPropondo(true)}>
            <FileText size={18} className="shrink-0" /> <span className="max-lg:sr-only">{t.proposta.abrir}</span>
          </button>
          {lancar}
        </div>
      </Titulo>
      <div className="-mt-3 mb-5 grid items-end gap-3 sm:grid-cols-[15rem_1fr]">
        {campoPeriodo}
        {periodo === 'datas' && (
          <div className="grid grid-cols-2 gap-3 sm:max-w-md">
            <CampoData key={`de${de}`} opcional rotulo={t.caixa.de} inicial={de} aoMudar={(dia) => setDatas([dia, ate])} />
            <CampoData key={`ate${ate}`} opcional rotulo={t.agenda.ate} inicial={ate} min={de} aoMudar={(dia) => setDatas([de, dia])} />
          </div>
        )}
      </div>
      {falhou && <Falha tentar={recarrega} />}
      {!chegou && !falhou && <Carregando className="" />}

      {chegou && <div aria-busy={trocando} className="transition-opacity aria-busy:opacity-50 aria-busy:delay-300">
        <div className={`mb-3 grid grid-cols-1 gap-3 ${porMes && porMes.length > 1 ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]' : ''}`}>
          <Palco foto={banda?.banda.foto} estilo={banda?.banda.generoMusical} className="flex min-h-60 flex-col justify-end p-5 sm:p-6">
            <h2 className="flex items-center gap-1 text-base !leading-snug !font-semibold !tracking-normal">{!nome ? t.caixa.saldoGeral : de && ate ? `${t.caixa.saldoDe} ${nome}` : `${t.caixa.saldo} ${nome}`} {olho}</h2>
            <strong className="mt-2 block text-[clamp(1.75rem,3.4vw,2.75rem)] leading-none font-extrabold tracking-tight">{esconde(reais(entrou - saiu, idioma))}</strong>
            {diferenca !== 0 && !escondido && (
              <p className="mt-3 flex items-start gap-1.5 text-[15px] text-wrap text-suave">
                <ArrowUp size={17} className={`mt-0.5 shrink-0 ${diferenca < 0 ? 'rotate-180' : ''}`} />
                {reais(Math.abs(diferenca), idioma)} {diferenca > 0 ? t.caixa.aMais : t.caixa.aMenos} {new Intl.DateTimeFormat(idioma, { month: 'long' }).format(antes!.inicio)}
              </p>
            )}
          </Palco>
          {/* Um mês só não mostra evolução */}
          {meses && porMes.length > 1 && (
            <Grafico
              meses={meses}
              escolhido={escolhido}
              escondido={escondido}
              aoEscolher={(mes) => {
                setPeriodo(mes === hoje.slice(0, 7) ? 'mes' : 'datas')
                setDatas(doMes(new Date(`${mes}-01T12:00`)))
              }}
            />
          )}
        </div>
        <section aria-label={t.caixa.resumo} className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {numeros.map(([nome, valor, Icone, cor]) => (
            <div key={nome} className="min-w-0 rounded-xl bg-aba p-4 sm:p-5">
              <h2 className="flex items-center gap-2 text-[15px] !leading-snug !font-semibold !tracking-normal text-suave"><Icone size={17} className="shrink-0" /> {nome}</h2>
              <strong className={`mt-2 block font-extrabold tracking-tight whitespace-nowrap lg:text-[clamp(1rem,1.6vw,1.375rem)] ${valor < 1e6 ? 'text-[clamp(0.85rem,4.4vw,1.375rem)]' : 'text-[clamp(0.75rem,4vw,1.375rem)]'} ${cor}`}>{esconde(reais(valor, idioma))}</strong>
            </div>
          ))}
        </section>

        {pendentes.length > 0 && (
          <section ref={acertar} className="mb-10 scroll-mt-24">
            <h2 className="mb-4 text-2xl">{t.caixa.aAcertar}</h2>
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {pendentes.map((l) => (
                <li key={l.id} className="surge flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl bg-aba p-4">
                  <div className="min-w-0 flex-1 basis-32">
                    <button className="block text-left font-bold wrap-anywhere hover:underline" aria-label={`${t.agenda.editar}: ${nomeDo(l)}`} onClick={() => setEditando(l)}>{nomeDo(l)}</button>
                    <span className="text-[15px] text-suave">{l.tipo === 'RECEITA' ? t.caixa.aReceber : t.caixa.aPagar} · {diaDoAno(l.dataTransacao, idioma)}</span>
                  </div>
                  <strong className="font-extrabold tracking-tight whitespace-nowrap">{reais(l.valor, idioma)}</strong>
                  <button className={`${estiloLeve} bg-fundo`} aria-label={`${l.tipo === 'RECEITA' ? t.caixa.recebi : t.caixa.paguei}: ${nomeDo(l)}`} onClick={() => acerta(l)}><Check size={18} /> {l.tipo === 'RECEITA' ? t.caixa.recebi : t.caixa.paguei}</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(gastos.length > 1 || pessoas.length > 0) && (
          <div className="mb-10 grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
            {gastos.length > 1 && <Categorias totais={gastos} escondido={escondido} />}
            {pessoas.length > 0 && <Pessoas totais={pessoas} escondido={escondido} />}
          </div>
        )}

        <section className="mb-12">
          <div className="mb-5 grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_15rem_15rem]">
            <div className="col-span-full lg:col-span-1">
              <h2 className="text-2xl">{t.caixa.lancamentos}</h2>
              {pendentes.length > 0 && situacao === 'pagas' && (
                <button className="min-h-9 text-[15px] text-suave underline" onClick={() => acertar.current?.scrollIntoView({ behavior: 'smooth' })}>{pendentes.length} {t.caixa.aindaAcertar}</button>
              )}
            </div>
            <Opcoes rotulo={t.caixa.categoria} valor={escolhida} aoMudar={setCategoria} itens={[{ valor: 'todas', nome: t.repertorio.todas }, ...categorias.map((c) => ({ valor: c, nome: c }))]} />
            <Opcoes rotulo={t.repertorio.situacao} valor={situacao} aoMudar={(outra) => setSituacao(outra as Situacoes)} itens={Object.entries(t.caixa.filtroSituacao).map(([valor, nome]) => ({ valor, nome }))} />
          </div>
          <div className="grid grid-cols-1 gap-6">
            {[...dias].map(([dia, doDia]) => (
              <section key={dia}>
                <h3 className="mb-2 pl-1 font-semibold text-suave">{diaPorExtenso(dia, idioma)}{!dia.startsWith(hoje.slice(0, 4)) && `, ${dia.slice(0, 4)}`}</h3>
                <ul className="rounded-xl bg-aba px-4 sm:px-5">
                  {doDia.map((l) => (
                    <li key={l.id} className="relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3.5 border-t-2 border-fundo py-3 first:border-0 lg:grid-cols-[auto_1fr_auto_8.5rem_auto]">
                      <span className={`grid size-10 place-items-center rounded-full ${l.tipo === 'RECEITA' ? 'bg-entrada text-fundo' : 'bg-erro text-erro-tinta'}`}>
                        {l.tipo === 'RECEITA' ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                      </span>
                      <div className="min-w-0">
                        {/* No celular a linha inteira abre a edição */}
                        <button className="line-clamp-2 text-left font-bold wrap-anywhere after:absolute after:inset-0 lg:after:hidden" aria-label={`${t.agenda.editar}: ${nomeDo(l)}`} onClick={() => setEditando(l)}>{nomeDo(l)}</button>
                        <span className="block text-[15px] break-words text-suave">
                          {l.descricao && l.categoria}
                          {l.descricao && l.evento && ' · '}
                          {l.evento && <Link className="relative z-1 underline" to={`/agenda/${l.evento.id}`}>{l.evento.titulo ?? t.agenda.tipos[l.evento.tipo]}</Link>}
                          {l.arquivos.length > 0 && <Paperclip size={15} className="ml-1.5 inline lg:hidden" aria-label={t.arquivos.comprovante} />}
                        </span>
                      </div>
                      <div className="text-right lg:contents">
                        <strong className={`block font-extrabold tracking-tight whitespace-nowrap lg:order-2 lg:text-right ${l.tipo === 'RECEITA' ? 'text-entrada' : 'text-erro-tinta'}`}>
                          {l.tipo === 'RECEITA' ? '+' : '−'} {reais(l.valor, idioma)}
                        </strong>
                        <span className="relative z-1 mt-1.5 inline-block lg:order-1 lg:mt-0"><Situacao lancamento={l} aoTocar={() => acerta(l)} /></span>
                      </div>
                      <div className="-mr-2 flex items-center justify-end max-lg:hidden lg:order-3">
                        <Anexos arquivos={l.arquivos} dono={l.id} alvo={nomeDo(l)} comprovante />
                        <BotaoIcone nome={t.agenda.editar} alvo={nomeDo(l)} Icone={Pencil} aoClicar={() => setEditando(l)} />
                        <BotaoIcone nome={t.agenda.excluir} alvo={nomeDo(l)} Icone={Trash2} aoClicar={() => setExcluindo(l)} />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {lista?.length === 0 && <Vazio Icone={Wallet} texto={dados?.length ? t.caixa.vazio : t.caixa.semNada}>{!dados?.length && lancar}</Vazio>}
          </div>
        </section>
      </div>}

      {acertando && <Acerta lancamento={acertando} aoFechar={() => setAcertando(undefined)} />}
      {propondo && <JanelaProposta aoFechar={() => setPropondo(false)} />}
      {(editando || novo) && banda && (
        <FormularioLancamento
          bandaId={banda.banda.id}
          // O comprovante enviado com a janela aberta precisa aparecer nela
          lancamento={editando === 'novo' ? undefined : (dados?.find((l) => l.id === editando?.id) ?? editando)}
          aoExcluir={(l) => {
            setEditando(undefined)
            setExcluindo(l)
          }}
          aoFechar={() => {
            setEditando(undefined)
            if (novo) fechaNovo()
          }}
        />
      )}
      {excluindo && (
        <Excluir
          nome={t.caixa.excluir}
          texto={`${nomeDo(excluindo)}, ${reais(excluindo.valor, idioma)}. ${t.caixa.excluirTexto}`}
          caminho={`/financeiro/${excluindo.id}`}
          aoFechar={() => setExcluindo(undefined)}
        />
      )}
    </>
  )
}

function Situacao({ lancamento, aoTocar }: { lancamento: Lancamento; aoTocar: () => void }) {
  const { t } = usePreferencias()
  const pendente = lancamento.status === 'PENDENTE'
  return (
    <button
      className={`min-h-11 rounded-lg px-3.5 text-[15px] font-bold whitespace-nowrap transition-colors ${pendente ? 'bg-(--t-selo) text-(--t-selo-tinta)' : 'bg-fundo'}`}
      title={pendente ? t.caixa.marcarPago : t.caixa.marcarPendente}
      onClick={aoTocar}
    >
      {pendente ? (lancamento.tipo === 'RECEITA' ? t.caixa.aReceber : t.caixa.aPagar) : situacaoDe(lancamento, t)}
    </button>
  )
}
