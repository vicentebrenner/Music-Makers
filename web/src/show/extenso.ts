import type { Idioma } from '../preferencias/contexto'

const PT = {
  ate19: ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'],
  dezenas: ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'],
  centenas: ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'],
}
const EN = {
  ate19: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  dezenas: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'],
}

const junta = (partes: string[], por: string) => partes.filter(Boolean).join(por)
const dezena = (n: number, { ate19, dezenas }: typeof EN, por: string) => (n < 20 ? ate19[n] : junta([dezenas[Math.floor(n / 10)], ate19[n % 10]], por))

function centenaPt(n: number) {
  return n === 100 ? 'cem' : junta([PT.centenas[Math.floor(n / 100)], dezena(n % 100, PT, ' e ')], ' e ')
}
function centenaEn(n: number) {
  return junta([n > 99 ? `${EN.ate19[Math.floor(n / 100)]} hundred` : '', dezena(n % 100, EN, '-')], ' ')
}

function inteiroPt(n: number) {
  const [milhoes, mil, resto] = [Math.floor(n / 1e6), Math.floor(n / 1e3) % 1e3, n % 1e3]
  const partes = [
    [milhoes, milhoes && `${centenaPt(milhoes)} ${milhoes > 1 ? 'milhões' : 'milhão'}`],
    [mil, mil && (mil > 1 ? `${centenaPt(mil)} mil` : 'mil')],
    [resto, resto && centenaPt(resto)],
  ].filter(([valor]) => valor) as [number, string][]
  // "mil e duzentos", "mil duzentos e trinta": o "e" só vem antes do último grupo redondo ou menor que cem
  return partes.map(([valor, texto], i) => (i === 0 ? '' : i === partes.length - 1 && (valor < 100 || valor % 100 === 0) ? ' e ' : ' ') + texto).join('')
}
const inteiroEn = (n: number) =>
  junta([n >= 1e6 ? `${centenaEn(Math.floor(n / 1e6))} million` : '', n % 1e6 >= 1e3 ? `${centenaEn(Math.floor(n / 1e3) % 1e3)} thousand` : '', centenaEn(n % 1e3)], ' ')

// Valor por extenso, até 999 milhões
export function extenso(valor: number, idioma: Idioma) {
  const total = Math.round(valor * 100)
  const [reais, centavos] = [Math.floor(total / 100), total % 100]
  if (idioma === 'en') {
    return junta([reais ? `${inteiroEn(reais)} Brazilian ${reais > 1 ? 'reais' : 'real'}` : '', centavos ? `${centenaEn(centavos)} ${centavos > 1 ? 'centavos' : 'centavo'}` : ''], ' and ')
  }
  const moeda = reais > 1 ? 'reais' : 'real'
  return junta([reais ? `${inteiroPt(reais)} ${reais % 1e6 ? '' : 'de '}${moeda}` : '', centavos ? `${centenaPt(centavos)} ${centavos > 1 ? 'centavos' : 'centavo'}` : ''], ' e ')
}
