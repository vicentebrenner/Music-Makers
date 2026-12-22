import { Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { tocaTrecho } from './instrumentos/som'

const musicas = [
  { nome: 'Estrada de chão', tom: 'G', bpm: 96, situacao: 'pronta', capa: ['#f2a600', '#c81f2a'], acordes: ['G', 'D', 'Em', 'C'] },
  { nome: 'Noite no galpão', tom: 'Am', bpm: 84, situacao: 'emEstudo', capa: ['#257de0', '#2f1478'], acordes: ['Am', 'F', 'C', 'G'] },
  { nome: 'Vento norte', tom: 'Em', bpm: 112, situacao: 'pronta', capa: ['#00b894', '#0b4f6c'], acordes: ['Em', 'C', 'G', 'D'] },
  { nome: 'Valsa da serra', tom: 'D', bpm: 104, situacao: 'nova', capa: ['#ee7fac', '#6a4ce2'], acordes: ['D', 'Bm', 'G', 'A'] },
  { nome: 'Lua de abril', tom: 'C', bpm: 76, situacao: 'pronta', capa: ['#9b7bff', '#17181c'], acordes: ['C', 'Am', 'F', 'G'] },
] as const

const Capa = ({ cores: [de, ate], className }: { cores: readonly [string, string]; className: string }) => (
  <span className={`relative shrink-0 overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${de}, ${ate})` }}>
    <i className="absolute -right-1/4 -bottom-1/4 size-3/4 rounded-full bg-white/25" />
  </span>
)

// Um violão tocado pelo próprio navegador: nenhuma gravação é baixada
export function Tocador() {
  const { t } = usePreferencias()
  const [atual, setAtual] = useState(0)
  const [tocando, setTocando] = useState<{ vez: number; dura: number }>()
  const para = useRef<() => void>(null)
  const relogio = useRef(0)

  const pausa = () => {
    clearTimeout(relogio.current)
    para.current?.()
    para.current = null
    setTocando(undefined)
  }
  const toca = (i: number) => {
    pausa()
    const { bpm, acordes } = musicas[i]
    const trecho = tocaTrecho(bpm, acordes)
    para.current = trecho.para
    setAtual(i)
    setTocando({ vez: Date.now(), dura: trecho.dura })
    relogio.current = window.setTimeout(() => toca((i + 1) % musicas.length), trecho.dura * 1000)
  }
  useEffect(
    () => () => {
      clearTimeout(relogio.current)
      para.current?.()
    },
    [],
  )

  const musica = musicas[atual]
  const passa = (passo: number) => toca((atual + passo + musicas.length) % musicas.length)
  const estiloBotao = 'grid size-11 place-items-center rounded-full transition-colors hover:bg-aba'

  return (
    <div className="overflow-hidden rounded-[32px] bg-fundo text-left text-tinta">
      <ul className="grid gap-1 p-3 sm:p-4">
        {musicas.map(({ nome, tom, bpm, situacao, capa }, i) => {
          const esta = i === atual && tocando
          return (
            <li key={nome}>
              <button
                className={`group flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors hover:bg-aba ${i === atual ? 'bg-aba' : ''}`}
                aria-label={`${esta ? t.inicio.tocador.pausar : t.inicio.tocador.tocar} ${nome}`}
                onClick={() => (esta ? pausa() : toca(i))}
              >
                <span className="relative grid place-items-center">
                  <Capa cores={capa} className="size-12 rounded-xl" />
                  <span className="absolute text-white">
                    {esta ? <span className="ondas" aria-hidden="true"><i /><i /><i /></span> : <Play size={20} fill="currentColor" className="transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100" />}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate">{nome}</b>
                  <span className="text-[15px] text-suave">{tom} · {bpm} BPM</span>
                </span>
                <span className={`rounded-full px-3 py-1 text-[13px] font-bold whitespace-nowrap ${situacao === 'pronta' ? 'bg-entrada text-fundo' : 'bg-(--t-selo) text-(--t-selo-tinta)'}`}>{t.telas[situacao]}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="border-t border-aba p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <Capa cores={musica.capa} className={`size-12 rounded-full ${tocando ? 'gira-disco' : ''}`} />
          <b className="min-w-0 flex-1 truncate">{musica.nome}</b>
          <button className={`${estiloBotao} max-[379px]:hidden`} aria-label={t.inicio.tocador.anterior} onClick={() => passa(-1)}><SkipBack size={19} fill="currentColor" /></button>
          <button className="grid size-13 place-items-center rounded-full bg-destaque text-destaque-tinta" aria-label={tocando ? t.inicio.tocador.pausar : t.inicio.tocador.tocar} onClick={() => (tocando ? pausa() : toca(atual))}>
            {tocando ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
          </button>
          <button className={estiloBotao} aria-label={t.inicio.tocador.proxima} onClick={() => passa(1)}><SkipForward size={19} fill="currentColor" /></button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-aba" aria-hidden="true">
          {tocando && <i key={tocando.vez} className="andamento block h-full rounded-full bg-destaque" style={{ '--dura': `${tocando.dura}s` } as CSSProperties} />}
        </div>
      </div>
    </div>
  )
}
