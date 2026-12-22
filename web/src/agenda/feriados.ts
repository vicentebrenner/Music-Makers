import type { Textos } from '../preferencias/pt'
import { chave, somaDias } from './datas'

type Feriado = keyof Textos['agenda']['feriados']

const fixos: Record<string, Feriado> = {
  '01-01': 'anoNovo', '04-21': 'tiradentes', '05-01': 'trabalho', '09-07': 'independencia', '10-12': 'aparecida',
  '11-02': 'finados', '11-15': 'republica', '11-20': 'consciencia', '12-25': 'natal',
}
// Dias de distância da Páscoa
const moveis: [number, Feriado][] = [[-48, 'carnaval'], [-47, 'carnaval'], [-2, 'sextaSanta'], [0, 'pascoa'], [60, 'corpus']]

// Regra de Meeus, vale para qualquer ano do calendário atual
function pascoa(ano: number) {
  const [a, b, c] = [ano % 19, Math.floor(ano / 100), ano % 100]
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114
  return new Date(ano, Math.floor(n / 31) - 1, (n % 31) + 1)
}

// Os nacionais e os pontos facultativos mais comuns
export function feriadoDe(dia: string): Feriado | undefined {
  const inicio = pascoa(Number(dia.slice(0, 4)))
  return fixos[dia.slice(5)] ?? moveis.find(([dias]) => chave(somaDias(inicio, dias)) === dia)?.[1]
}
