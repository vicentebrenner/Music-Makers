import { Disc3, Drum, Guitar, KeyboardMusic, MicVocal, Music, Piano, type LucideIcon } from 'lucide-react'
import { createElement } from 'react'
import type { Idioma } from '../preferencias/contexto'
import { emItens, instrumentos } from './listas'

const icones: Record<string, LucideIcon> = {
  Vocal: MicVocal, 'Backing Vocal': MicVocal, Violão: Guitar, Guitarra: Guitar, Baixo: Guitar, Ukulele: Guitar, Cavaquinho: Guitar, Banjo: Guitar,
  Bateria: Drum, Percussão: Drum, Teclado: KeyboardMusic, Piano: Piano, 'DJ / Controladora': Disc3,
}
export const iconeDo = (instrumento: string) => icones[instrumento] ?? Music

// Para as listas de escolha
export const instrumentosComIcone = (idioma: Idioma) => emItens(instrumentos, idioma).map((item) => ({ ...item, icone: createElement(iconeDo(item.valor), { size: 20 }) }))
