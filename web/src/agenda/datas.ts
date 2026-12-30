import type { Evento } from '../api/cliente'
import type { Idioma } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'

// O servidor manda a data e a hora do relógio da banda, sem fuso: "2026-12-31T20:00:00"
const dois = (n: number) => String(n).padStart(2, '0')
export const chave = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
export const diaDe = (texto: string) => texto.slice(0, 10)
export const somaDias = (d: Date, dias: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias)

// O sueco escreve a data no mesmo formato do servidor
export const agora = (instante?: string) => (instante ? new Date(instante) : new Date()).toLocaleString('sv', { timeZone: 'America/Sao_Paulo' }).replace(' ', 'T')

const comHoras = (idioma: Idioma) => ({ hour: idioma === 'en' ? 'numeric' : '2-digit', minute: '2-digit' }) as const

export const hora = (texto: string, idioma: Idioma) =>
  new Intl.DateTimeFormat(idioma, comHoras(idioma)).format(new Date(texto))

// "3 de jan., 21:00"
export const diaEHora = (texto: string, idioma: Idioma) => new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'short', ...comHoras(idioma) }).format(new Date(texto))

// Só a hora, sem o dia: "18:00:00"
export const horario = (valor: string, idioma: Idioma) => hora(`2000-01-01T${valor}`, idioma)

export function diaPorExtenso(texto: string, idioma: Idioma) {
  const nome = new Intl.DateTimeFormat(idioma, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${diaDe(texto)}T12:00`))
  return nome[0].toUpperCase() + nome.slice(1)
}

// "30 de março", com o ano só quando não é este
export function diaDoAno(dia: string, idioma: Idioma) {
  const data = new Date(`${dia}T12:00`)
  return new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'long', ...(data.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }).format(data)
}

export function diaDaSemana(texto: string, idioma: Idioma) {
  const nome = new Intl.DateTimeFormat(idioma, { weekday: 'short' }).format(new Date(`${diaDe(texto)}T12:00`)).replace('.', '')
  return nome[0].toUpperCase() + nome.slice(1)
}

export const nomeDoEvento = (evento: Pick<Evento, 'tipo' | 'titulo'>, t: Textos) => evento.titulo ?? t.agenda.tipos[evento.tipo]

// Só quem cuida da agenda recebe a lista de pessoas, e com ela o total
export const quantosVao = ({ confirmados, pessoas }: Pick<Evento, 'confirmados' | 'pessoas'>, t: Textos) =>
  pessoas ? `${confirmados} ${t.agenda.de} ${pessoas.length} ${t.agenda.confirmados}` : `${confirmados} ${confirmados === 1 ? t.agenda.confirmado : t.agenda.confirmados}`

// As semanas inteiras que cobrem o mês, começando no domingo. Recebe o dia 1º
export function diasDoMes(mes: Date) {
  const inicio = somaDias(mes, -mes.getDay())
  const ultimo = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  return Array.from({ length: Math.ceil((mes.getDay() + ultimo) / 7) * 7 }, (_, i) => somaDias(inicio, i))
}
