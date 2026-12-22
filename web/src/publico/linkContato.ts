const numeroDoWhatsApp = (texto: string) => {
  const numero = texto.replace(/\D/g, '')
  return numero.length <= 11 ? `55${numero}` : numero
}
export const linkDoWhatsApp = (texto: string) => `https://wa.me/${numeroDoWhatsApp(texto)}`

// O contato da banda é texto livre: só vira botão quando dá para ter certeza do que é
export function linkDoContato(texto: string) {
  const limpo = texto.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo)) return `mailto:${limpo}`
  if (/^@[\w.]{2,30}$/.test(limpo)) return `https://www.instagram.com/${limpo.slice(1)}/`
  if (/^\+?[\d\s().-]+$/.test(limpo) && /^\d{10,13}$/.test(limpo.replace(/\D/g, ''))) return linkDoWhatsApp(limpo)
  return null
}
