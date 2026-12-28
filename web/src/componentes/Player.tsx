import { Pause, Play, RotateCcw, RotateCw } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Arquivo } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { tempo } from '../repertorio/tempo'

const PULO = 10
// Uma música de cada vez
let tocando: HTMLAudioElement | undefined

// No cartão, só o play. No palco, também voltar, avançar e a barra de tempo
export function Player({ arquivo, nome, completo, className = 'size-11 bg-fundo' }: { arquivo: Arquivo; nome: string; completo?: boolean; className?: string }) {
  const { t } = usePreferencias()
  const audio = useRef<HTMLAudioElement>(null)
  const [ligado, setLigado] = useState(false)
  const [agora, setAgora] = useState(0)
  const [dura, setDura] = useState(0)
  const [falhou, setFalhou] = useState(false)

  const alterna = () => {
    const a = audio.current!
    if (!a.paused) return a.pause()
    if (tocando !== a) tocando?.pause()
    tocando = a
    setFalhou(false)
    a.play().catch(() => {})
  }
  const vai = (para: number) => {
    audio.current!.currentTime = Math.max(0, Math.min(dura || Infinity, para))
  }
  const Icone = ligado ? Pause : Play
  const botao = (
    <button type="button" className={`grid shrink-0 place-items-center rounded-full transition-[filter] hover:brightness-110 ${className}`} aria-label={`${ligado ? t.player.pausar : t.player.tocar}: ${nome}`} title={ligado ? t.player.pausar : t.player.tocar} onClick={alterna}>
      <Icone size={completo ? 30 : 18} fill="currentColor" />
    </button>
  )

  return (
    <>
      <audio
        ref={audio}
        src={`/api/arquivos/${arquivo.id}/conteudo`}
        preload={completo ? 'metadata' : 'none'}
        onPlay={() => setLigado(true)}
        onPause={() => setLigado(false)}
        onTimeUpdate={(e) => setAgora(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDura(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        onError={() => {
          setLigado(false)
          setFalhou(completo || tocando === audio.current)
        }}
      />
      {completo ? (
        <div className="grid w-full max-w-2xl gap-2">
          <div className="flex items-center gap-3">
            <button type="button" className={estiloPulo} aria-label={t.player.volta} title={t.player.volta} onClick={() => vai(agora - PULO)}><RotateCcw size={24} /></button>
            {botao}
            <button type="button" className={estiloPulo} aria-label={t.player.avanca} title={t.player.avanca} onClick={() => vai(agora + PULO)}><RotateCw size={24} /></button>
            <span className="text-suave tabular-nums">{tempo(Math.floor(agora))}{dura > 0 && ` / ${tempo(Math.floor(dura))}`}</span>
          </div>
          <input type="range" className="h-8 w-full cursor-pointer accent-destaque" aria-label={t.player.posicao} aria-valuetext={tempo(Math.floor(agora))} min={0} max={dura || 1} step={1} value={Math.min(agora, dura || 1)} onChange={(e) => vai(Number(e.target.value))} />
        </div>
      ) : botao}
      {falhou && <p role="alert" className="text-[15px] text-erro-tinta">{t.player.falhou}</p>}
    </>
  )
}

const estiloPulo = 'grid size-13 shrink-0 place-items-center rounded-full bg-aba'
