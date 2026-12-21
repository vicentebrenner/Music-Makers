let audio: AudioContext | undefined

// Duas palhetas levemente desafinadas e uma oitava abaixo, como o registro de uma gaita
const VOZES = [
  { oitava: 1, desafino: -8 },
  { oitava: 1, desafino: 8 },
  { oitava: 0.5, desafino: 0 },
]

export function tocaNota(nota: number) {
  // No iPhone, sem isto a chave de silencioso corta o som da página
  const sessao = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (sessao) sessao.type = 'playback'
  audio ??= new AudioContext()
  void audio.resume()
  const agora = audio.currentTime
  const frequencia = 440 * 2 ** ((nota - 69) / 12)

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
