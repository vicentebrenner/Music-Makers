import amanhecer from './gravacoes/amanhecer.mp3'
import danubioAzul from './gravacoes/danubio-azul.mp3'
import guilhermeTell from './gravacoes/guilherme-tell.mp3'
import reiDaMontanha from './gravacoes/rei-da-montanha.mp3'
import type { Musica } from './instrumentos/som'

// Todas em domínio público, sem precisar de crédito. As gravações são da Musopen (Grieg) e da banda dos fuzileiros
// navais dos EUA (Rossini e Strauss), tiradas do Wikimedia Commons. As outras, quem toca é o nosso violão
type Faixa = (Musica | { bpm: number; gravacao: string }) & { nome: string; tom: string; situacao: 'pronta' | 'emEstudo' | 'nova'; capa: readonly [string, string] }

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

// Em ordem alfabética
export const musicas: Faixa[] = [
  { nome: 'Bella Ciao', tom: 'Gm', bpm: 132, partes: 2, dedilhado: [0, 2, 1, 2], situacao: 'nova', capa: ['#e5343f', '#17181c'], compassos: [['', 'D4 G4 A4'], ...ciao, ['Gm', 'G4:5 D4 G4 A4'], ...ciao, ['Gm', 'G4:8']] },
  {
    nome: 'Für Elise', tom: 'Am', bpm: 72, partes: 4, dedilhado: [0, 1, 2], umaVez: true, situacao: 'emEstudo', capa: ['#ee7fac', '#6a4ce2'],
    compassos: [
      ['', 'E5 D#5'], ...elise, ['E', 'B4:3 E4 G#4 B4'], ['Am', 'C5:3 E4 E5 D#5'], ...elise, ['E', 'B4:3 E4 C5 B4'], ['Am', 'A4:3 B4 C5 D5'],
      ['C', 'E5:3 G4 F5 E5'], ['G', 'D5:3 F4 E5 D5'], ['Am', 'C5:3 E4 D5 C5'], ['E', 'B4:3 E4 E5:2'], ['', 'E5 D#5 E5 D#5 E5 D#5'],
      ...elise, ['E', 'B4:3 E4 G#4 B4'], ['Am', 'C5:3 E4 E5 D#5'], ...elise, ['E', 'B4:3 E4 C5 B4'], ['Am', 'A4:6'],
    ],
  },
  { nome: 'Hall of the Mountain King', tom: 'Bm', bpm: 130, gravacao: reiDaMontanha, situacao: 'pronta', capa: ['#00b894', '#0b4f6c'] },
  { nome: 'Korobeiniki', tom: 'Am', bpm: 144, partes: 2, dedilhado: [0, 2, 1, 2], situacao: 'emEstudo', capa: ['#9b7bff', '#17181c'], compassos: [...korobeiniki, ...korobeiniki] },
  { nome: 'Morning Mood', tom: 'E', bpm: 60, gravacao: amanhecer, situacao: 'pronta', capa: ['#ffb84d', '#e0567a'] },
  { nome: 'The Blue Danube', tom: 'Eb', bpm: 196, gravacao: danubioAzul, situacao: 'nova', capa: ['#257de0', '#2f1478'] },
  { nome: 'William Tell Overture', tom: 'E', bpm: 152, gravacao: guilhermeTell, situacao: 'pronta', capa: ['#f2a600', '#c81f2a'] },
]
