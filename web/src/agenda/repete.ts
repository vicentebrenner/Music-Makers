import type { Idioma } from '../preferencias/contexto'
import { chave, somaDias } from './datas'

export type Repeticao = { cada: 'semana'; semanas: number; dias: number[] } | { cada: 'mes'; peloDia: boolean }

const data = (dia: string) => new Date(`${dia}T12:00`)
// Dias. A série vai até um ano à frente
export const REPETE_ATE = 366
// 5 é o último do mês, que às vezes é o quarto
const ordem = (dia: Date) => Math.ceil(dia.getDate() / 7)

function noMes(inicio: Date, meses: number, peloDia: boolean) {
  const [ano, mes] = [inicio.getFullYear(), inicio.getMonth() + meses]
  const ultimo = new Date(ano, mes + 1, 0)
  if (peloDia) return new Date(ano, mes, Math.min(inicio.getDate(), ultimo.getDate()))
  if (ordem(inicio) === 5) return somaDias(ultimo, -((ultimo.getDay() - inicio.getDay() + 7) % 7))
  const primeiro = new Date(ano, mes, 1)
  return somaDias(primeiro, ((inicio.getDay() - primeiro.getDay() + 7) % 7) + (ordem(inicio) - 1) * 7)
}

// Todos os dias da repetição, do primeiro até o limite. Mês sem dia 31 usa o último dia
export function datasDe(dia: string, ate: string, regra: Repeticao) {
  const inicio = data(dia)
  if (regra.cada === 'mes') return Array.from({ length: 13 }, (_, i) => chave(noMes(inicio, i, regra.peloDia))).filter((d) => d <= ate)
  const total = Math.min(REPETE_ATE, Math.round((data(ate).getTime() - inicio.getTime()) / 864e5))
  return Array.from({ length: Math.max(0, total + 1) }, (_, i) => i)
    .filter((i) => regra.dias.includes((inicio.getDay() + i) % 7) && Math.floor((inicio.getDay() + i) / 7) % regra.semanas === 0)
    .map((i) => chave(somaDias(inicio, i)))
}

const masculino = (dia: number) => dia === 0 || dia === 6
const nomeDoDia = (dia: number, idioma: Idioma) => new Intl.DateTimeFormat(idioma, { weekday: 'long' }).format(new Date(2023, 0, dia + 1)).replace('-feira', '')

// A regra em palavras: "Toda terça e quinta", "Todo mês, no primeiro sábado"
export function regraEscrita(dia: string, regra: Repeticao, idioma: Idioma) {
  const inicio = data(dia)
  const ingles = idioma === 'en'
  if (regra.cada === 'mes') {
    const numero = inicio.getDate()
    if (regra.peloDia) return ingles ? `Every month on day ${numero}${numero > 28 ? ' (or the last day)' : ''}` : `Todo dia ${numero}${numero > 28 ? ' (ou o último do mês)' : ''}`
    const qual = ordem(inicio) - 1
    const nome = nomeDoDia(inicio.getDay(), idioma)
    if (ingles) return `Every month on the ${['first', 'second', 'third', 'fourth', 'last'][qual]} ${nome}`
    const ordinal = ['primeir', 'segund', 'terceir', 'quart', 'últim'][qual]
    return masculino(inicio.getDay()) ? `Todo mês, no ${ordinal}o ${nome}` : `Todo mês, na ${ordinal}a ${nome}`
  }
  const dias = [...regra.dias].sort()
  if (dias.length === 0) return ''
  const nomes = new Intl.ListFormat(idioma).format(dias.map((d) => nomeDoDia(d, idioma)))
  const todos = dias.length === 7
  if (ingles) return regra.semanas > 1 ? `Every ${regra.semanas} weeks on ${nomes}` : todos ? 'Every day' : `Every ${nomes}`
  if (regra.semanas > 1) return `A cada ${regra.semanas} semanas, ${masculino(dias[0]) ? 'no' : 'na'} ${nomes}`
  return todos ? 'Todos os dias' : `${masculino(dias[0]) ? 'Todo' : 'Toda'} ${nomes}`
}
