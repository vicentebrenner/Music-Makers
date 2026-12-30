import writeExcelFile from 'write-excel-file/browser'
import { diaDe, nomeDoEvento } from '../agenda/datas'
import type { Lancamento } from '../api/cliente'
import type { Textos } from '../preferencias/pt'
import { gastosPorCategoria, nomeDo, pagoPorPessoa, situacaoDe, somas } from './somas'

const CABECALHO = 4

// Duas abas: a lista do período, com filtro, e o resumo
export function fazPlanilha(lancamentos: Lancamento[], { banda, periodo, cor, t }: { banda: string; periodo: string; cor: string; t: Textos }) {
  const p = t.caixa.planilha
  const dinheiro = { format: '"R$" #,##0.00;[Red]-"R$" #,##0.00', align: 'right' as const }
  const texto = (value: string) => ({ value, type: String, wrap: true, alignVertical: 'top' as const })
  const faixa = (nomes: string[]) => nomes.map((value, i) => ({ value, fontWeight: 'bold' as const, textColor: '#ffffff', backgroundColor: cor, height: 24, alignVertical: 'center' as const, align: i === nomes.length - 1 ? ('right' as const) : undefined }))
  const titulo = (value: string) => [{ value, fontWeight: 'bold' as const, fontSize: 16, height: 26 }]
  const apoio = (value: string) => [{ value, textColor: '#5b606a' }]
  const { entrou, saiu, aReceber, aPagar } = somas(lancamentos)
  const ultima = CABECALHO + lancamentos.length

  const lista = [
    titulo(banda),
    apoio(`${t.caixa.titulo} · ${periodo}`),
    [],
    faixa([...t.caixa.colunas]),
    ...lancamentos.map((l) => [
      // Meia-noite em UTC: a planilha não tem fuso
      { value: new Date(`${diaDe(l.dataTransacao)}T00:00Z`), type: Date, format: p.data, align: 'left' as const, alignVertical: 'top' as const },
      texto(t.caixa.tipos[l.tipo]),
      texto(nomeDo(l)),
      texto(l.categoria),
      texto(l.evento ? nomeDoEvento(l.evento, t) : ''),
      texto(situacaoDe(l, t)),
      { value: l.tipo === 'RECEITA' ? l.valor : -l.valor, type: Number, alignVertical: 'top' as const, ...dinheiro },
    ]),
    [],
    // Conta de novo se alguém mudar um valor na planilha
    [{ value: p.total, fontWeight: 'bold' as const }, null, null, null, null, null, { formula: `SUMIFS(G${CABECALHO + 1}:G${ultima},F${CABECALHO + 1}:F${ultima},"<>${t.caixa.situacoes.PENDENTE}")`, value: entrou - saiu, type: Number, fontWeight: 'bold' as const, ...dinheiro }],
  ]
  const bloco = (nome: string, linhas: [string, number][]) => (linhas.length ? [[], faixa([nome, t.caixa.valor]), ...linhas.map(([rotulo, value]) => [texto(rotulo), { value, type: Number, ...dinheiro }])] : [])
  const resumo = [
    titulo(banda),
    apoio(`${p.resumo} · ${periodo}`),
    ...bloco(p.resumo, [[t.painel.entrou, entrou], [t.caixa.saiu, -saiu], [t.caixa.saldo, entrou - saiu], [t.caixa.aReceber, aReceber], [t.caixa.aPagar, -aPagar]]),
    ...bloco(t.caixa.gastos, gastosPorCategoria(lancamentos)),
    ...bloco(t.caixa.porPessoa, pagoPorPessoa(lancamentos).filter((x) => x.pago).map((x) => [x.pessoa.nome, x.pago])),
  ]
  return writeExcelFile([
    {
      sheet: t.caixa.lancamentos,
      data: lista,
      columns: [12, 11, 34, 16, 28, 13, 16].map((width) => ({ width })),
      stickyRowsCount: CABECALHO,
      autoFilter: { from: { row: CABECALHO, column: 1 }, to: { row: ultima, column: 7 } },
      orientation: 'landscape',
    },
    { sheet: p.resumo, data: resumo, columns: [{ width: 34 }, { width: 18 }] },
  ]).toBlob()
}
