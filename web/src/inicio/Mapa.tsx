import { Check } from 'lucide-react'
import { useState } from 'react'
import { Inicial } from '../componentes/Inicial'
import { instrumentos as nomesInstrumentos, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

// Contorno do Rio Grande do Sul (malha do IBGE, simplificada) em um quadro de 100 de largura
const ESTADO = 'M46.2 71.4L49.0 73.5L50.1 77.8L52.7 80.2L56.0 81.8L58.3 80.8L58.6 79.3L60.7 78.7L61.7 77.5L60.5 77.0L61.8 74.4L63.0 74.2L62.2 76.8L63.3 78.9L63.0 81.5L61.7 84.3L60.3 85.5L58.2 83.8L56.6 83.8L56.0 86.8L54.9 88.4L54.1 87.7L52.3 90.5L52.8 93.2L51.8 94.6L51.6 96.9L53.5 97.7L61.0 90.9L64.6 84.8L67.2 77.1L69.7 74.5L69.4 71.2L67.6 69.9L68.1 69.0L69.0 67.7L70.4 67.6L70.8 64.8L71.9 62.0L75.7 61.4L75.6 59.7L78.0 58.7L77.2 57.0L77.9 55.5L78.8 55.5L78.7 52.2L79.5 52.2L80.2 49.8L81.8 49.1L80.9 47.1L79.4 46.0L79.7 43.5L80.1 43.3L80.6 45.4L82.8 46.5L82.9 48.5L84.5 49.1L84.6 47.5L87.9 46.9L88.4 45.6L89.4 46.4L88.9 49.9L87.0 48.1L87.5 53.1L86.7 54.7L84.0 55.9L84.1 57.4L81.3 59.4L81.6 61.6L80.6 64.1L79.0 65.2L78.1 64.6L75.2 68.7L72.9 69.2L72.1 70.2L69.6 69.7L70.7 71.0L69.9 74.2L73.0 70.9L78.2 67.6L85.6 60.2L92.0 50.1L96.0 39.4L99.9 32.8L96.8 30.9L94.8 31.8L95.7 33.2L94.4 32.0L94.5 30.9L96.0 30.7L96.8 29.0L97.1 24.0L98.3 23.8L99.0 22.3L100.0 22.6L99.7 20.9L98.6 20.2L96.6 19.8L95.4 20.4L88.5 19.1L82.9 11.4L77.8 7.6L76.6 6.8L76.2 7.1L75.5 5.8L73.0 6.3L71.1 4.1L68.0 3.5L67.6 2.4L67.1 3.3L65.9 2.9L65.4 1.8L62.1 2.8L60.1 1.1L58.6 1.8L58.0 0.0L55.8 1.5L54.1 1.7L54.5 0.6L53.7 0.3L52.0 1.5L46.2 0.9L44.1 3.1L43.2 2.5L42.8 4.3L41.9 5.2L40.3 4.6L39.5 5.7L38.1 5.4L37.5 6.6L35.2 6.5L34.1 8.9L32.2 11.2L30.3 11.2L27.3 14.6L23.1 16.9L24.4 18.3L24.1 19.4L22.1 18.5L21.7 20.4L19.9 21.0L20.2 21.8L17.7 24.7L16.4 25.2L16.1 26.9L14.7 29.2L12.7 29.8L11.8 32.4L7.9 37.5L5.9 39.3L4.5 39.5L3.4 41.1L3.4 42.3L1.6 44.3L0.0 45.3L0.3 46.4L2.6 47.2L4.9 46.9L6.1 44.4L9.4 44.0L11.9 45.7L13.3 48.0L14.3 48.4L15.4 50.1L17.8 51.6L18.3 53.1L19.9 54.3L20.1 58.6L21.8 58.5L24.4 56.7L25.5 54.9L27.3 57.5L28.4 58.0L29.7 61.1L31.9 62.3L32.4 61.6L34.9 63.9L38.1 64.1L39.6 65.8L39.8 67.0L44.4 71.1Z'
const ALTURA = 97.7
const cidades = {
  'Porto Alegre': [80.7, 43.2],
  'Caxias do Sul': [81.3, 30.5],
  'Passo Fundo': [65.7, 17.2],
  'Santa Maria': [48, 38.1],
  Pelotas: [66.5, 68.7],
  Uruguaiana: [6.4, 39.1],
} as const
const BANDA = cidades['Porto Alegre']

// Os mesmos pesos que o app usa para comparar músico e vaga
const pesos = { INSTRUMENTO: 40, CIDADE: 20, ESTADO: 15, NIVEL: 15, ESTILO: 10 }
type Motivo = keyof typeof pesos
type Musico = { nome: string; cidade: keyof typeof cidades; motivos: Motivo[] }

const musicos: Record<string, Musico[]> = {
  Bateria: [
    { nome: 'Lia Prado', cidade: 'Caxias do Sul', motivos: ['INSTRUMENTO', 'ESTADO', 'NIVEL', 'ESTILO'] },
    { nome: 'Teo Lima', cidade: 'Santa Maria', motivos: ['INSTRUMENTO', 'ESTADO', 'ESTILO'] },
    { nome: 'Nina Reis', cidade: 'Pelotas', motivos: ['INSTRUMENTO', 'ESTADO'] },
  ],
  Baixo: [
    { nome: 'Caio Nunes', cidade: 'Porto Alegre', motivos: ['INSTRUMENTO', 'CIDADE', 'ESTADO', 'NIVEL', 'ESTILO'] },
    { nome: 'Bia Rocha', cidade: 'Passo Fundo', motivos: ['INSTRUMENTO', 'ESTADO', 'NIVEL'] },
    { nome: 'Davi Melo', cidade: 'Uruguaiana', motivos: ['INSTRUMENTO', 'ESTADO'] },
  ],
  Teclado: [
    { nome: 'Ravi Alves', cidade: 'Pelotas', motivos: ['INSTRUMENTO', 'ESTADO', 'NIVEL', 'ESTILO'] },
    { nome: 'Júlia Dias', cidade: 'Caxias do Sul', motivos: ['INSTRUMENTO', 'ESTADO', 'ESTILO'] },
    { nome: 'Igor Luz', cidade: 'Passo Fundo', motivos: ['INSTRUMENTO', 'ESTADO'] },
  ],
}
const nota = (m: Musico) => m.motivos.reduce((soma, motivo) => soma + pesos[motivo], 0)

export function Mapa() {
  const { t, idioma } = usePreferencias()
  const [instrumento, setInstrumento] = useState('Bateria')
  const [escolhido, setEscolhido] = useState(0)
  const lista = musicos[instrumento]
  const musico = lista[escolhido]
  const [x, y] = cidades[musico.cidade]

  return (
    <div className="grid w-full gap-4">
      <div className="flex flex-wrap gap-2 max-md:justify-center" role="group" aria-label={t.inicio.quemFalta}>
        {Object.keys(musicos).map((nome) => (
          <button
            key={nome}
            aria-pressed={nome === instrumento}
            className="min-h-11 rounded-full bg-white px-5 font-bold text-[#17181c] transition-colors aria-pressed:bg-destaque aria-pressed:text-destaque-tinta"
            onClick={() => {
              setInstrumento(nome)
              setEscolhido(0)
            }}
          >
            {noIdioma(nome, nomesInstrumentos, idioma)}
          </button>
        ))}
      </div>
      <div className="relative mx-auto w-full max-w-[520px] px-4">
        <div className="relative" style={{ aspectRatio: `100 / ${ALTURA}` }}>
          <svg viewBox={`-1 -1 102 ${ALTURA + 2}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <path d={ESTADO} fill="#fff" stroke="#c9ced9" strokeWidth=".7" strokeLinejoin="round" />
            <line key={musico.nome} className="rota" x1={BANDA[0]} y1={BANDA[1]} x2={x} y2={y} pathLength="1" stroke="var(--destaque)" strokeWidth="1" strokeLinecap="round" />
            <circle className="pulsa" cx={BANDA[0]} cy={BANDA[1]} r="4" fill="var(--destaque)" />
            <circle cx={BANDA[0]} cy={BANDA[1]} r="1.8" fill="#17181c" />
          </svg>
          {lista.map((m, i) => {
            const [px, py] = cidades[m.cidade]
            return (
              <button
                key={m.nome}
                className="surge group absolute -mt-6 -ml-6 grid size-12 place-items-center rounded-full"
                style={{ left: `${px}%`, top: `${(py / ALTURA) * 100}%` }}
                aria-pressed={i === escolhido}
                aria-label={`${m.nome}, ${m.cidade}, ${nota(m)}%`}
                onClick={() => setEscolhido(i)}
              >
                <Inicial nome={m.nome} className="size-9 border-3 border-white text-sm shadow-lg transition-transform group-hover:scale-110 group-aria-pressed:scale-130" />
              </button>
            )
          })}
        </div>
      </div>
      <div key={musico.nome} className="surge flex items-center gap-4 rounded-3xl bg-fundo p-4 text-left text-tinta sm:p-5" aria-live="polite">
        <div className="min-w-0 flex-1">
          <b className="block text-xl tracking-tight">{musico.nome}</b>
          <span className="text-[15px] text-suave">{noIdioma(instrumento, nomesInstrumentos, idioma)} · {musico.cidade}</span>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {musico.motivos.map((motivo) => <li key={motivo} className="flex items-center gap-1 rounded-full bg-aba px-3 py-1 text-[13px] font-bold"><Check size={13} /> {t.vagas.motivos[motivo]}</li>)}
          </ul>
        </div>
        <b className="text-4xl font-[850] tracking-tighter sm:text-5xl">{nota(musico)}%</b>
      </div>
    </div>
  )
}
