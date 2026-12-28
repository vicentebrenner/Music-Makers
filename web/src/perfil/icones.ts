import { Disc3, Drum, Guitar, KeyboardMusic, MicVocal, Music, Piano, type LucideIcon } from 'lucide-react'

const icones: Record<string, LucideIcon> = {
  Vocal: MicVocal, 'Backing Vocal': MicVocal, Violão: Guitar, Guitarra: Guitar, Baixo: Guitar, Ukulele: Guitar, Cavaquinho: Guitar, Banjo: Guitar,
  Bateria: Drum, Percussão: Drum, Teclado: KeyboardMusic, Piano: Piano, 'DJ / Controladora': Disc3,
}
export const iconeDo = (instrumento: string) => icones[instrumento] ?? Music
