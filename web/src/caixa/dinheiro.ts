import type { Idioma } from '../preferencias/contexto'

export const reais = (valor: number, idioma: Idioma) => new Intl.NumberFormat(idioma, { style: 'currency', currency: 'BRL' }).format(valor)

// A partir de um milhão não cabe no cartão: R$ 1,25 mi
export const reaisCurto = (valor: number, idioma: Idioma) =>
  Math.abs(valor) < 1e6 ? reais(valor, idioma) : new Intl.NumberFormat(idioma, { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 2 }).format(valor)

export const paraCampo = (valor: number, idioma: Idioma) => new Intl.NumberFormat(idioma, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valor)

// Quem digita só números vê o valor se formar a partir dos centavos: 15, 150, 1500 viram 0,15, 1,50, 15,00
export function mascara(texto: string, idioma: Idioma) {
  const numeros = texto.replace(/\D/g, '').slice(0, 10)
  return numeros && new Intl.NumberFormat(idioma, { minimumFractionDigits: 2 }).format(Number(numeros) / 100)
}

// Aceita 1500, 1.500,50 e 1,500.50. O que não é valor vira NaN
export function leValor(texto: string) {
  const limpo = texto.replace(/^\s*R\$/i, '').trim()
  if (!/^\d[\d.,]*$/.test(limpo)) return NaN
  const centavos = limpo.match(/[.,](\d{1,2})$/)
  const inteiro = (centavos ? limpo.slice(0, centavos.index) : limpo).replace(/\D/g, '')
  return Number(`${inteiro}.${centavos?.[1] ?? 0}`)
}

// Reparte em centavos: o que sobra da conta vai para os primeiros
export function reparte(total: number, pessoas: number) {
  const centavos = Math.round(total * 100)
  return Array.from({ length: pessoas }, (_, i) => (Math.floor(centavos / pessoas) + (i < centavos % pessoas ? 1 : 0)) / 100)
}

export function baixaCsv(nome: string, cabecalho: string[], linhas: string[][], idioma: Idioma) {
  const separador = idioma === 'en' ? ',' : ';'
  // Aspas em volta e apóstrofo no começo: a planilha não pode ler o texto como fórmula
  const celula = (texto: string) => `"${texto.replace(/^(?=[=+\-@\t\r])/, "'").replaceAll('"', '""')}"`
  const texto = [cabecalho, ...linhas].map((l) => l.map(celula).join(separador)).join('\r\n')
  baixa(nome, new Blob(['\uFEFF', texto], { type: 'text/csv;charset=utf-8' }))
}

export function baixa(nome: string, arquivo: Blob) {
  const url = URL.createObjectURL(arquivo)
  Object.assign(document.createElement('a'), { href: url, download: nome.replace(/[\\/:*?"<>|]/g, '') }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
