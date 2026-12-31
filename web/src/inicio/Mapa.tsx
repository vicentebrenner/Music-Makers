import { Check, Disc3, Drum, Guitar, KeyboardMusic, Mic } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Simbolo } from '../componentes/Logo'
import { instrumentos, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

// Contornos do IBGE simplificados, em um quadro de até 100. A banda fica na primeira cidade
type Lugar = { contorno: string; largura: number; altura: number; cidades: [nome: string, x: number, y: number][] }
const mapas = import.meta.glob<Lugar>('./mapas/*.json', { import: 'default' })
const BRASIL = 'BR'

// O Cloudflare diz o estado aproximado de quem visita. Sem resposta ou fora do Brasil, vale o mapa do país
const estadoDaVisita = () =>
  fetch('/regiao', { signal: AbortSignal.timeout(3000) })
    .then((r) => r.json() as Promise<{ uf: string | null }>)
    .then(({ uf }) => (uf && `./mapas/${uf}.json` in mapas ? uf : BRASIL))
    .catch(() => BRASIL)

// Os mesmos pesos que o app usa para comparar músico e vaga (Compatibilidade.java): mudar os dois juntos
const pesos = { INSTRUMENTO: 40, ESTADO: 15, NIVEL: 15, ESTILO: 10 }
const RECOMENDA = 60
type Motivo = keyof typeof pesos

const musicos: { nome: string; instrumento: string; Icone: typeof Drum; motivos: Motivo[] }[] = [
  { nome: 'Lia Prado', instrumento: 'Bateria', Icone: Drum, motivos: ['NIVEL', 'ESTILO'] },
  { nome: 'Caio Nunes', instrumento: 'Violão', Icone: Guitar, motivos: ['NIVEL'] },
  { nome: 'Nina Reis', instrumento: 'Vocal', Icone: Mic, motivos: ['ESTILO'] },
  { nome: 'Ravi Alves', instrumento: 'Teclado', Icone: KeyboardMusic, motivos: [] },
  { nome: 'Bia Rocha', instrumento: 'DJ / Controladora', Icone: Disc3, motivos: ['NIVEL', 'ESTILO'] },
]

export function Mapa() {
  const { t, idioma } = usePreferencias()
  const [lugar, setLugar] = useState<Lugar & { uf: string }>()
  const [escolhido, setEscolhido] = useState(0)
  useEffect(() => {
    let saiu = false
    void estadoDaVisita()
      .then(async (uf) => ({ uf, ...(await mapas[`./mapas/${uf}.json`]()) }))
      .then((achado) => !saiu && setLugar(achado), () => {})
    return () => {
      saiu = true
    }
  }, [])
  if (!lugar) return <div className="h-[min(520px,110vw)] w-full" />

  const { contorno, largura, altura, uf, cidades: [banda, ...cidades] } = lugar
  const motivosDe = (i: number): Motivo[] => ['INSTRUMENTO', ...(uf === BRASIL ? [] : ['ESTADO' as const]), ...musicos[i].motivos]
  const nota = (i: number) => motivosDe(i).reduce((soma, motivo) => soma + pesos[motivo], 0)
  const musico = musicos[escolhido]
  const [cidade, x, y] = cidades[escolhido]
  const recomenda = nota(escolhido) >= RECOMENDA

  return (
    <div className="grid w-full gap-6">
      <div className="mx-auto w-full max-w-[520px] px-5" role="group" aria-label={t.inicio.quemFalta}>
        <div className="relative mx-auto" style={{ width: `${largura}%`, aspectRatio: `${largura} / ${altura}` }}>
          <svg viewBox={`-1 -1 ${largura + 2} ${altura + 2}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            <path d={contorno} fill="#fff" stroke="#c9ced9" strokeWidth=".7" strokeLinejoin="round" />
            <line key={escolhido} className="rota" x1={banda[1]} y1={banda[2]} x2={x} y2={y} pathLength="1" stroke="var(--destaque)" strokeWidth="1" strokeLinecap="round" />
            <circle className="pulsa" cx={banda[1]} cy={banda[2]} r="4" fill="var(--destaque)" />
            <circle cx={banda[1]} cy={banda[2]} r="1.8" fill="#17181c" />
          </svg>
          {musicos.map(({ nome, instrumento, Icone }, i) => (
            <button
              key={nome}
              className="surge group absolute -mt-6 -ml-6 grid size-12 place-items-center rounded-full aria-pressed:z-1"
              style={{ left: `${(cidades[i][1] / largura) * 100}%`, top: `${(cidades[i][2] / altura) * 100}%` }}
              aria-pressed={i === escolhido}
              aria-label={`${nome}, ${noIdioma(instrumento, instrumentos, idioma)}, ${cidades[i][0]}, ${nota(i)}%`}
              onClick={() => setEscolhido(i)}
            >
              <span className="grid size-9 place-items-center rounded-full border-3 border-white bg-[#17181c] text-white shadow-lg transition-[scale,background-color] group-hover:scale-110 group-aria-pressed:scale-125 group-aria-pressed:bg-destaque"><Icone size={16} /></span>
            </button>
          ))}
        </div>
      </div>
      <div key={escolhido} className="surge rounded-xl bg-fundo p-4 text-left text-tinta sm:p-5" aria-live="polite">
        <div className="flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <b className="block text-xl tracking-tight">{musico.nome}</b>
            <span className="text-[15px] text-suave">{noIdioma(musico.instrumento, instrumentos, idioma)} · {cidade}</span>
          </div>
          <b className="text-4xl font-extrabold tracking-tighter sm:text-5xl">{nota(escolhido)}%</b>
        </div>
        <p className="mt-3 flex items-center gap-2 text-[15px] font-bold">{recomenda && <Simbolo className="size-6" />} {recomenda ? t.inicio.recomenda : `${t.inicio.combina} ${nota(escolhido)}%`}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {motivosDe(escolhido).map((motivo) => <li key={motivo} className="flex items-center gap-1 rounded-lg bg-aba px-3 py-1 text-[13px] font-bold"><Check size={13} /> {t.vagas.motivos[motivo]}</li>)}
        </ul>
      </div>
    </div>
  )
}
