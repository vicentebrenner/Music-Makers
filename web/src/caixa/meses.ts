import { chave, diaDoAno, somaDias } from '../agenda/datas'
import type { Idioma } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'

export type Mes = { chave: string; inicio: Date; entrou: number; saiu: number }

const QUANTOS = 6

// Os últimos seis, com zero em quem não teve movimento
export function seisMeses(hoje: string, dados: { mes: string; entrou: number; saiu: number }[]): Mes[] {
  const [ano, mes] = hoje.split('-').map(Number)
  return Array.from({ length: QUANTOS }, (_, i) => {
    const inicio = new Date(ano, mes - QUANTOS + i, 1)
    const nome = chave(inicio).slice(0, 7)
    const { entrou = 0, saiu = 0 } = dados.find((d) => d.mes === nome) ?? {}
    return { chave: nome, inicio, entrou, saiu }
  })
}

export const doMes = (inicio: Date) => [chave(inicio), chave(somaDias(new Date(inicio.getFullYear(), inicio.getMonth() + 1, 1), -1))]

// O mês inteiro que o período cobre, se for um só
export const mesDo = (de: string, ate: string) => (de.endsWith('-01') && ate === doMes(new Date(`${de}T12:00`))[1] ? de.slice(0, 7) : undefined)

// "dezembro", "2026", "1 a 15 de dezembro". Sem começo e sem fim é tudo
export function nomeDoPeriodo(de: string, ate: string, hoje: string, idioma: Idioma, t: Textos) {
  if (!de && !ate) return ''
  const [inicio, fim] = [new Date(`${de}T12:00`), new Date(`${ate}T12:00`)]
  const outroAno = [de, ate].some((dia) => dia && dia.slice(0, 4) !== hoje.slice(0, 4))
  if (mesDo(de, ate)) return new Intl.DateTimeFormat(idioma, { month: 'long', ...(outroAno && { year: 'numeric' }) }).format(inicio)
  if (de.endsWith('-01-01') && ate === `${de.slice(0, 4)}-12-31`) return de.slice(0, 4)
  if (!ate) return `${t.caixa.desde} ${diaDoAno(de, idioma)}`
  if (!de) return `${t.caixa.ateDia} ${diaDoAno(ate, idioma)}`
  return new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'long', ...(outroAno && { year: 'numeric' }) }).formatRange(inicio, fim).replace(/\s*–\s*/, ` ${t.caixa.a} `)
}
