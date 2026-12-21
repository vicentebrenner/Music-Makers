// Segundos <-> "3:35" ou "1:02:40"
export function tempo(segundos: number) {
  const [h, m, s] = [Math.floor(segundos / 3600), Math.floor((segundos % 3600) / 60), segundos % 60]
  const dois = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${dois(m)}:${dois(s)}` : `${m}:${dois(s)}`
}

// Vazio vira zero. Texto que não é tempo vira undefined
export function leTempo(texto: string) {
  if (!texto.trim()) return 0
  if (!/^\d{1,3}(:[0-5]?\d){1,2}$/.test(texto.trim())) return undefined
  return texto.split(':').reduce((total, parte) => total * 60 + Number(parte), 0)
}

export const detalhes = (m: { tom: string | null; bpm: number | null; duracao: number | null }) =>
  [m.tom, m.bpm && `${m.bpm} BPM`, m.duracao && tempo(m.duracao)].filter(Boolean).join(' · ')

export const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
