import { createLucideIcon, Disc3, Drum, Guitar, GuitarElectric, KeyboardMusic, MicVocal, Music, Piano, type LucideIcon } from 'lucide-react'
import { createElement } from 'react'
import type { Idioma } from '../preferencias/contexto'
import { emItens, instrumentos } from './listas'

// O Lucide não tem estes: mesmo traço, para não ficar tudo com cara de violão
const Baixo = createLucideIcon('baixo', [
  ['path', { d: 'm12.2 11.8 8.6-8.6', key: 'braco' }],
  ['path', { d: 'm16.6 4.8 2.6 2.6M19.5 1.9l2.6 2.6', key: 'tarraxas' }],
  ['path', { d: 'm6 16 2 2', key: 'ponte' }],
  ['path', { d: 'M8.23 9.85a3 3 0 0 1 1.28-1.454 1 1 0 0 1 1.496.815 4 4 0 0 0 3.783 3.783 1 1 0 0 1 .815 1.496 3 3 0 0 1-1.454 1.28l-.92.38A2 2 0 0 0 12 18a4 4 0 0 1-4 4 6 6 0 0 1-6-6 4 4 0 0 1 4-4 2 2 0 0 0 1.85-1.23z', key: 'corpo' }],
])
const Cavaquinho = createLucideIcon('cavaquinho', [
  ['path', { d: 'M12 11.5V6', key: 'braco' }],
  ['path', { d: 'M10.5 2h3l-.5 4h-2z', key: 'mao' }],
  ['path', { d: 'M8 3h1M8 5h1M15 3h1M15 5h1', key: 'tarraxas' }],
  ['path', { d: 'M12 9.5c-2.2 0-3.5 1.1-3.5 2.7 0 1.3-.6 1.7-1.2 2.4A4.3 4.3 0 0 0 6.3 17.4C6.3 20.2 8.8 22 12 22s5.7-1.8 5.7-4.6a4.3 4.3 0 0 0-1-2.8c-.6-.7-1.2-1.1-1.2-2.4 0-1.6-1.3-2.7-3.5-2.7z', key: 'corpo' }],
  ['circle', { cx: '12', cy: '16', r: '1.5', key: 'boca' }],
])
const Banjo = createLucideIcon('banjo', [
  ['path', { d: 'M12 11V2M10 3h4M10 6h4', key: 'braco' }],
  ['circle', { cx: '12', cy: '16.5', r: '5.5', key: 'corpo' }],
  ['path', { d: 'M10.5 18.5h3', key: 'cavalete' }],
])

const icones: Record<string, LucideIcon> = {
  Vocal: MicVocal, 'Backing Vocal': MicVocal, Violão: Guitar, Guitarra: GuitarElectric, Baixo, Ukulele: Cavaquinho, Cavaquinho, Banjo,
  Bateria: Drum, Percussão: Drum, Teclado: KeyboardMusic, Piano: Piano, 'DJ / Controladora': Disc3,
}
export const iconeDo = (instrumento: string) => icones[instrumento] ?? Music

// Para as listas de escolha
export const instrumentosComIcone = (idioma: Idioma) => emItens(instrumentos, idioma).map((item) => ({ ...item, icone: createElement(iconeDo(item.valor), { size: 20 }) }))
