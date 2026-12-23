let audio: AudioContext | undefined

export function ligaSom() {
  // No iPhone, sem isto a chave de silencioso corta o som da página
  const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (sessao) sessao.type = 'playback'
  audio ??= new AudioContext()
  void audio.resume()
  return audio
}

const frequenciaDa = (nota: number) => 440 * 2 ** ((nota - 69) / 12)

// Duas palhetas levemente desafinadas e uma oitava abaixo, como o registro de uma gaita
const VOZES = [
  { oitava: 1, desafino: -8 },
  { oitava: 1, desafino: 8 },
  { oitava: 0.5, desafino: 0 },
]

export function tocaNota(nota: number) {
  const audio = ligaSom()
  const agora = audio.currentTime
  const frequencia = frequenciaDa(nota)

  const filtro = new BiquadFilterNode(audio, { type: 'lowpass', frequency: Math.min(6000, frequencia * 6) })
  const volume = new GainNode(audio, { gain: 0 })
  volume.gain.setValueAtTime(0, agora)
  volume.gain.linearRampToValueAtTime(0.075, agora + 0.06)
  volume.gain.setValueAtTime(0.075, agora + 0.35)
  volume.gain.exponentialRampToValueAtTime(0.001, agora + 0.95)
  filtro.connect(volume).connect(audio.destination)

  for (const { oitava, desafino } of VOZES) {
    const voz = new OscillatorNode(audio, { type: 'sawtooth', frequency: frequencia * oitava, detune: desafino })
    voz.connect(filtro)
    voz.start(agora)
    voz.stop(agora + 1)
  }
}

// Corda dedilhada (Karplus-Strong): um sopro de ruído que gira e vai se apagando
const cordas = new Map<number, AudioBuffer>()
function corda(audio: AudioContext, nota: number) {
  const pronta = cordas.get(nota)
  if (pronta) return pronta
  const volta = Math.round(audio.sampleRate / frequenciaDa(nota))
  const som = audio.createBuffer(1, Math.round(audio.sampleRate * 2.4), audio.sampleRate)
  const dados = som.getChannelData(0)
  let macio = 0
  for (let i = 0; i < volta; i++) dados[i] = macio = macio * 0.45 + (Math.random() * 2 - 1) * 0.55
  for (let i = volta; i < dados.length; i++) dados[i] = 0.4985 * (dados[i - volta] + dados[Math.max(0, i - volta - 1)])
  for (let i = 1; i <= 2000; i++) dados[dados.length - i] *= i / 2000
  cordas.set(nota, som)
  return som
}

export function tocaCorda(nota: number, espera = 0, saida?: AudioNode, volume = 0.32) {
  const audio = ligaSom()
  const buffer = corda(audio, nota)
  // A volta tem um número inteiro de amostras: a velocidade corrige a afinação que se perde no arredondamento
  const afina = (frequenciaDa(nota) * (Math.round(audio.sampleRate / frequenciaDa(nota)) + 0.5)) / audio.sampleRate
  const fonte = new AudioBufferSourceNode(audio, { buffer, playbackRate: afina })
  fonte.connect(new GainNode(audio, { gain: volume })).connect(saida ?? audio.destination)
  fonte.start(audio.currentTime + espera)
}

// Guitarra: a mesma corda passando por uma distorção e por um alto-falante abafado
const curva = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 512 - 1) * 7))
export function tocaGuitarra(nota: number, espera = 0) {
  const audio = ligaSom()
  const saida = new GainNode(audio, { gain: 0.6 })
  const caixa = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 3400, Q: 0.8 })
  const volume = new GainNode(audio, { gain: 0.22 })
  saida.connect(new WaveShaperNode(audio, { curve: curva, oversample: '2x' })).connect(caixa).connect(volume).connect(audio.destination)
  tocaCorda(nota, espera, saida)
}

export type Peca = 'bumbo' | 'caixa' | 'tom1' | 'tom2' | 'surdo' | 'chimbal' | 'ataque' | 'conducao'
const TAMBORES = { bumbo: [130, 44, 0.42, 0.65], tom1: [230, 150, 0.38, 0.36], tom2: [180, 112, 0.45, 0.36], surdo: [125, 72, 0.6, 0.45], caixa: [220, 170, 0.14, 0.25] }
const RUIDOS = { caixa: [1800, 0.2, 0.32], chimbal: [8000, 0.09, 0.2], ataque: [4500, 1.5, 0.26], conducao: [6500, 0.9, 0.14] }
let chiado: AudioBuffer | undefined

export function tocaBateria(peca: Peca) {
  const audio = ligaSom()
  const agora = audio.currentTime
  const some = (inicio: number, dura: number) => {
    const volume = new GainNode(audio, { gain: inicio })
    volume.gain.setValueAtTime(inicio, agora)
    volume.gain.exponentialRampToValueAtTime(0.001, agora + dura)
    volume.connect(audio.destination)
    return volume
  }
  if (peca in TAMBORES) {
    const [de, ate, dura, forca] = TAMBORES[peca as keyof typeof TAMBORES]
    const voz = new OscillatorNode(audio, { frequency: de })
    voz.frequency.setValueAtTime(de, agora)
    voz.frequency.exponentialRampToValueAtTime(ate, agora + dura * 0.3)
    voz.connect(some(forca, dura))
    voz.start(agora)
    voz.stop(agora + dura)
  }
  if (peca in RUIDOS) {
    const [corte, dura, forca] = RUIDOS[peca as keyof typeof RUIDOS]
    if (!chiado) {
      chiado = audio.createBuffer(1, audio.sampleRate * 1.6, audio.sampleRate)
      chiado.getChannelData(0).forEach((_, i, dados) => (dados[i] = Math.random() * 2 - 1))
    }
    const fonte = new AudioBufferSourceNode(audio, { buffer: chiado })
    fonte.connect(new BiquadFilterNode(audio, { type: 'highpass', frequency: corte })).connect(some(forca, dura))
    fonte.start(agora)
    fonte.stop(agora + dura)
  }
}

// Cada compasso traz os acordes, que o dividem em partes iguais, e a melodia: nota:duração, com traço para pausa.
// A duração conta em partes da batida e vale 1 quando não aparece
export type Musica = {
  bpm: number
  partes: number
  compassos: [acordes: string, melodia: string][]
  // As notas do acorde que o acompanhamento toca, uma por parte (ou por colcheia, com quatro partes)
  dedilhado: number[]
  // Toca o dedilhado uma vez por acorde, em vez de repetir
  umaVez?: boolean
}

const NOTAS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const notaDe = (nome: string) => NOTAS.indexOf(nome.slice(0, -1)) + 12 * (Number(nome.at(-1)) + 1)

function acorde(nome: string) {
  const [, tom, tipo] = /^([A-G][#b]?)(.*)$/.exec(nome)!
  const baixo = 40 + ((NOTAS.indexOf(tom === 'Bb' ? 'A#' : tom) + 8) % 12)
  return [0, 7, tipo === '7' ? 10 : 12, tipo === 'm' ? 15 : 16].map((distancia) => baixo + distancia)
}

export function tocaMusica({ bpm, partes, compassos, dedilhado, umaVez }: Musica) {
  const audio = ligaSom()
  const saida = new GainNode(audio, { gain: 1 })
  saida.connect(audio.destination)
  const parte = 60 / bpm / partes
  const passo = partes === 4 && !umaVez ? 2 : 1
  let agora = 0
  for (const [acordes, melodia] of compassos) {
    const inicio = agora
    for (const [nota, dura = '1'] of melodia.split(' ').map((n) => n.split(':'))) {
      if (nota !== '-') tocaCorda(notaDe(nota), 0.05 + agora * parte, saida, 0.34)
      agora += Number(dura)
    }
    const nomes = acordes.split(' ').filter(Boolean)
    const espaco = (agora - inicio) / nomes.length
    nomes.forEach((nome, i) => {
      const notas = acorde(nome)
      const toques = umaVez ? dedilhado.length : espaco / passo
      for (let k = 0; k < toques; k++) tocaCorda(notas[dedilhado[k % dedilhado.length]], 0.05 + (inicio + i * espaco + k * passo) * parte, saida, 0.17)
    })
  }
  return { dura: agora * parte + 0.6, para: () => saida.disconnect() }
}

// Baixa a gravação só na hora de tocar. O som é ligado antes da espera: o iPhone só deixa dentro do toque
export async function tocaGravacao(endereco: string) {
  const audio = ligaSom()
  const resposta = await fetch(endereco)
  if (!resposta.ok) throw new Error(`Gravação: ${resposta.status}`)
  const buffer = await audio.decodeAudioData(await resposta.arrayBuffer())
  return () => {
    const fonte = new AudioBufferSourceNode(audio, { buffer })
    // Gravação de orquestra soa bem mais alta que o violão das outras músicas
    fonte.connect(new GainNode(audio, { gain: 0.6 })).connect(audio.destination)
    fonte.start()
    return { dura: buffer.duration, para: () => fonte.disconnect() }
  }
}
