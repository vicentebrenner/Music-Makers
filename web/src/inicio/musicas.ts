import type { Musica } from './instrumentos/som'

// Todas em domínio público: tradicionais ou de autores mortos há mais de 70 anos. Quem toca é o nosso violão
type Faixa = Musica & { nome: string; tom: string; situacao: 'pronta' | 'emEstudo' | 'nova'; capa: readonly [string, string] }

const prenda: Musica['compassos'] = [
  ['C', '-:2 C5 C5 C5 C5 B4 A4'],
  ['Dm', 'G4 G4 F4 E4 D4 D4 D4 E4'],
  ['G7', 'F4:2 B4:2 G4:2 F4:2'],
  ['C', 'E4:8'],
]
const ticoTico: Musica['compassos'] = [
  ['Am', 'F4 E4:2 A4:2 E4 D#4 E4'],
  ['E7', 'F4 E4:2 G#4:2 E4 D#4 E4'],
  ['E7', 'F4 E4 D5 B4 G#4 E4 D4 C#4'],
  ['Am', 'C4:5 A4 G#4 G4'],
]
const abreAlas: Musica['compassos'] = [
  ['Fm C7', 'G4 F4:5 G#4:4 G4:2 F4:2 E4:2'],
  ['Fm', 'F4:10 G#4:2 G#4:2 G4:2'],
  ['Fm C7', 'G4 F4:5 G#4:4 G4:2 F4:2 E4:2'],
  ['Fm', 'F4:10 F4:2 F4:2 D#4:2'],
  ['Bbm', 'D#4 C#4:7 F4:2 F4:2 D#4:2 C#4:2'],
  ['Fm', 'C4:10 C4:2 F4:2 G#4:2'],
  ['C7', 'C5:4 C5:4 A#4:2 A#4:2 G4:2 E4:2'],
]
const elise: Musica['compassos'] = [
  ['', 'E5 D#5 E5 B4 D5 C5'],
  ['Am', 'A4:3 C4 E4 A4'],
]
const ciao: Musica['compassos'] = [
  ['Gm', 'A#4 G4:4 D4 G4 A4'],
  ['Gm', 'A#4 G4:4 D4 G4 A4'],
  ['Gm', 'A#4:2 A4 G4 A#4:2 A4 G4'],
  ['D', 'D5:2 D5:2 D5 D5 C5 D5'],
  ['Cm', 'D#5 D#5:4 D#5 D5 C5'],
  ['Gm', 'D#5 D5:4 D5 C5 A#4'],
  ['D7', 'A4:2 D5:2 A#4:2 A4:2'],
]
const korobeiniki: Musica['compassos'] = [
  ['E7', 'E5:2 B4 C5 D5:2 C5 B4'],
  ['Am', 'A4:2 A4 C5 E5:2 D5 C5'],
  ['E7', 'B4:3 C5 D5:2 E5:2'],
  ['Am', 'C5:2 A4:2 A4:4'],
  ['Dm', '- D5:2 F5 A5:2 G5 F5'],
  ['C', 'E5:3 C5 E5:2 D5 C5'],
  ['E7', 'B4:2 B4 C5 D5:2 E5:2'],
  ['Am', 'C5:2 A4:2 A4:4'],
]

export const musicas: Faixa[] = [
  {
    nome: 'The House of the Rising Sun', tom: 'Am', bpm: 126, partes: 1, dedilhado: [0, 2, 3], situacao: 'pronta', capa: ['#f2a600', '#c81f2a'],
    compassos: [
      ['', 'E4'], ['Am', 'A4:2 B4'], ['C', 'C5:2 D5'], ['D', 'E5:2 C5'], ['F', 'A4:2 E5'], ['Am', 'A5:2 E5'], ['C', 'G5:2 E5:.5 D5:.5'], ['E', 'E5:3'], ['E', '-:2 E5'],
      ['Am', 'A5:2 G5'], ['C', 'E5:2 D5'], ['D', 'E5:2 A4'], ['F', 'C5:2 D5'], ['Am', 'E5:2 C5'], ['E', 'B4:2 G#4'], ['Am', 'A4:3'], ['Am', '-:3'],
    ],
  },
  {
    nome: 'Prenda Minha', tom: 'C', bpm: 60, partes: 4, dedilhado: [0, 2, 3, 2], situacao: 'pronta', capa: ['#00b894', '#0b4f6c'],
    compassos: [...prenda, ...prenda.slice(0, 3), ['C', 'E4:6 E4 F4'], ['Am', 'G4:2 A4:2 A4:2 G4:2'], ['Dm', 'F4 F4 F4 E4 D4 D4 D4 E4'], ['G7', 'F4:2 G4:2 G4:2 F4:2'], ['C', 'E4:8']],
  },
  {
    nome: 'Für Elise', tom: 'Am', bpm: 72, partes: 4, dedilhado: [0, 1, 2], umaVez: true, situacao: 'emEstudo', capa: ['#ee7fac', '#6a4ce2'],
    compassos: [
      ['', 'E5 D#5'], ...elise, ['E', 'B4:3 E4 G#4 B4'], ['Am', 'C5:3 E4 E5 D#5'], ...elise, ['E', 'B4:3 E4 C5 B4'], ['Am', 'A4:3 B4 C5 D5'],
      ['C', 'E5:3 G4 F5 E5'], ['G', 'D5:3 F4 E5 D5'], ['Am', 'C5:3 E4 D5 C5'], ['E', 'B4:3 E4 E5:2'], ['', 'E5 D#5 E5 D#5 E5 D#5'],
      ...elise, ['E', 'B4:3 E4 G#4 B4'], ['Am', 'C5:3 E4 E5 D#5'], ...elise, ['E', 'B4:3 E4 C5 B4'], ['Am', 'A4:6'],
    ],
  },
  {
    nome: 'Tico-Tico no Fubá', tom: 'Am', bpm: 88, partes: 4, dedilhado: [0, 2, 3, 2], situacao: 'nova', capa: ['#f7c600', '#0a8f4d'],
    compassos: [
      ['', 'E4 D#4 E4'], ...ticoTico, ['Dm', 'F4 A4 D5:3 C5 A4 F4'], ['Am', 'E4 A4 C5:3 C5 B4 A#4'], ['B7', 'B4 B3 F#3 B3 D#4 F#4 B4 A4'], ['E7', 'G#4 E5:2 E5:2 E4 D#4 E4'],
      ...ticoTico, ['Dm', 'F4 A4 D5:3 C5 B4 A4'], ['Am', 'E4 A4 C5:3 C5 B4 A#4'], ['E7', 'B4 E4 G#4 B4 E5 D5 C5 B4'], ['Am', 'A4:8'],
    ],
  },
  {
    nome: 'Canon in D', tom: 'D', bpm: 76, partes: 4, dedilhado: [0, 1, 2, 3], situacao: 'pronta', capa: ['#257de0', '#2f1478'],
    compassos: [
      ['D A', 'F#5:8 E5:8'], ['Bm F#m', 'D5:8 C#5:8'], ['G D', 'B4:8 A4:8'], ['G A', 'B4:8 C#5:8'],
      ['D A', 'A5:2 F#5 G5 A5:2 F#5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5'],
      ['Bm F#m', 'F#5:2 D5 E5 F#5:2 F#4 G4 A4 B4 A4 G4 A4 F#4 G4 A4'],
      ['G D', 'G4:2 B4 A4 G4:2 F#4 E4 F#4 E4 D4 E4 F#4 G4 A4 B4'],
      ['G A', 'G4:2 B4 A4 B4:2 C#5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5'],
      ['D', 'F#5:8'],
    ],
  },
  { nome: 'Ó Abre Alas', tom: 'Fm', bpm: 116, partes: 4, dedilhado: [0, 2, 1, 2], situacao: 'pronta', capa: ['#ff6b5e', '#8a1c7c'], compassos: [['', 'G#4:2 G#4:2 G4:2'], ...abreAlas, ['Fm', 'F4:10 G#4:2 G#4:2 G4:2'], ...abreAlas, ['Fm', 'F4:16']] },
  { nome: 'Bella Ciao', tom: 'Gm', bpm: 132, partes: 2, dedilhado: [0, 2, 1, 2], situacao: 'nova', capa: ['#e5343f', '#17181c'], compassos: [['', 'D4 G4 A4'], ...ciao, ['Gm', 'G4:5 D4 G4 A4'], ...ciao, ['Gm', 'G4:8']] },
  { nome: 'Korobeiniki', tom: 'Am', bpm: 144, partes: 2, dedilhado: [0, 2, 1, 2], situacao: 'emEstudo', capa: ['#9b7bff', '#17181c'], compassos: [...korobeiniki, ...korobeiniki] },
]
