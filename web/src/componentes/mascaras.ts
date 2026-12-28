// Cada uma recebe o que está no campo e devolve o que deve aparecer nele

const numeros = (texto: string) => texto.replace(/\D/g, '')

export const inteiro = (maximo: number) => (texto: string) => {
  const n = numeros(texto)
  return n && String(Math.min(maximo, Number(n)))
}

export function telefone(texto: string) {
  let n = numeros(texto)
  if (n.length > 11 && n.startsWith('55')) n = n.slice(2)
  n = n.slice(0, 11)
  if (n.length < 3) return n
  const meio = n.length > 10 ? 7 : 6
  return `(${n.slice(0, 2)}) ${n.slice(2, meio)}${n.length > meio ? `-${n.slice(meio)}` : ''}`
}
export const TELEFONE = String.raw`\(\d{2}\) \d{4,5}-\d{4}`

// Contato da banda aceita telefone ou e-mail
export const contato = (texto: string) =>
  /^[\d()\s+-]+$/.test(texto) ? telefone(texto) : texto.replace(/^\((\d+)\) ?([\d-]*)(?=[^\d-])/, (_, ddd: string, resto: string) => ddd + resto.replace('-', ''))

// Como na calculadora: 4, 43 e 434 viram 0:04, 0:43 e 4:34
export function duracao(texto: string) {
  const n = numeros(texto).replace(/^0+/, '').slice(0, 5)
  if (!n) return ''
  const cheio = n.padStart(3, '0')
  const [resto, segundos] = [cheio.slice(0, -2), cheio.slice(-2)]
  return resto.length > 2 ? `${resto.slice(0, -2)}:${resto.slice(-2)}:${segundos}` : `${resto}:${segundos}`
}
