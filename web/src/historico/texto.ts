import { horario } from '../agenda/datas'
import type { Registro } from '../api/cliente'
import { categoriaNoIdioma } from '../caixa/cores'
import { reais } from '../caixa/dinheiro'
import { funcaoNoIdioma } from '../perfil/listas'
import type { Idioma } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'
import { tempo } from '../repertorio/tempo'

const data = (texto: string, idioma: Idioma, comHora = true) =>
  new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'short', ...(comHora ? { hour: '2-digit', minute: '2-digit' } : { year: 'numeric' }) })
    .format(new Date(comHora ? texto : `${texto}T12:00`))

// Compromisso sem nome chega com o tipo no lugar
const doEvento = (nome: string, t: Textos) => t.agenda.tipos[nome as keyof Textos['agenda']['tipos']] ?? nome

// Os pedaços de índice ímpar são os nomes, que a tela põe em negrito
export function frase({ tipo, item, alvo, quando }: Registro, t: Textos, idioma: Idioma) {
  const nomes: Record<string, string> = {
    item: (quando ? doEvento(item ?? '', t) : (item ?? '')) + (tipo.startsWith('LANCAMENTO') && alvo ? ` (${alvo})` : ''),
    alvo: alvo ?? t.historico.contaExcluida.toLowerCase(),
    quando: quando ? data(quando, idioma) : '',
  }
  return t.historico.tipos[tipo].split(/\{(\w+)\}/).map((parte, i) => (i % 2 ? nomes[parte] : parte))
}

function mostra(campo: string, valor: string, t: Textos, idioma: Idioma): string {
  switch (campo) {
    case 'valor': return reais(Number(valor), idioma)
    case 'duracao': return tempo(Number(valor))
    case 'inicio':
    case 'fim': return data(valor, idioma)
    case 'chegada':
    case 'passagem': return horario(valor, idioma)
    case 'gestorAte':
    case 'data':
    case 'proximoEm':
    case 'prazo': return data(valor, idioma, false)
    case 'evento':
    case 'categoria': return categoriaNoIdioma(valor, idioma)
    case 'funcao': return funcaoNoIdioma(valor, idioma)
    case 'tipoEvento': return doEvento(valor, t)
    case 'tipoLancamento': return t.caixa.tipos[valor as keyof Textos['caixa']['tipos']] ?? valor
    case 'cor': return t.perfil.cores[valor as keyof Textos['perfil']['cores']] ?? valor
    case 'situacaoLancamento': return t.caixa.situacoes[valor as keyof Textos['caixa']['situacoes']] ?? valor
    case 'situacaoMusica': return t.repertorio.situacoes[valor as keyof Textos['repertorio']['situacoes']] ?? valor
    case 'pagamento': return t.vagas.pagamentos[valor as keyof Textos['vagas']['pagamentos']] ?? valor
    case 'etapa': return t.negociacoes.etapas[valor as keyof Textos['negociacoes']['etapas']] ?? valor
    case 'motivo': return t.negociacoes.motivos[valor as keyof Textos['negociacoes']['motivos']] ?? valor
    case 'situacaoVaga': return t.vagas.status[valor as keyof Textos['vagas']['status']] ?? valor
    default: return valor === 'true' ? t.historico.sim : valor
  }
}

type Mudanca = { nome: string; antes?: string; depois?: string }

// Nome do campo e o que mudou nele. Só o que mudou tem antes e depois
export function mudancas({ tipo, item, mudancas }: Registro, t: Textos, idioma: Idioma): Mudanca[] {
  if (tipo === 'SETLIST_MUDADO') {
    const [antes, depois] = [mudancas[0].de, mudancas[0].para].map((lista) => lista?.split('\n') ?? [])
    const entrou = depois.filter((m) => !antes.includes(m)).join(', ')
    const saiu = antes.filter((m) => !depois.includes(m)).join(', ')
    if (!entrou && !saiu) return [{ nome: t.historico.ordem }]
    return [{ nome: t.historico.entrou, depois: entrou }, { nome: t.historico.saiu, depois: saiu }].filter(({ depois }) => depois)
  }
  const mudou = /MUDAD[OA]$/.test(tipo)
  return mudancas
    // O nome e a hora de quem foi criado ou excluído já estão na frase
    .filter(({ campo, de, para }) => mudou || (campo !== 'inicio' && (de ?? para) !== item))
    .map(({ campo, de, para }) => {
      const nome = t.historico.campos[campo as keyof Textos['historico']['campos']] ?? campo
      const vazio = de === 'true' || para === 'true' ? t.historico.nao : t.historico.semValor
      const [antes, depois] = [de, para].map((valor) => (valor === null ? vazio : mostra(campo, valor, t, idioma)))
      return mudou && campo !== 'datas' ? { nome, antes, depois } : { nome, depois: de === null ? depois : antes }
    })
}
