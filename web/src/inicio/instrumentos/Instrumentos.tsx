import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { usePreferencias } from '../../preferencias/contexto'
import type { NomeInstrumento, Palco } from './palco'

const nomes: NomeInstrumento[] = ['gaita', 'violao', 'bateria', 'guitarra']
const ARRASTO = 50
const estiloSeta = 'grid size-13 shrink-0 place-items-center rounded-lg bg-aba transition-colors hover:bg-[color-mix(in_srgb,var(--aba),var(--tinta)_12%)] md:absolute md:top-[42%]'

// Sem placa de vídeo o 3D travaria a página: melhor nem baixar e mostrar a foto. O three.js reaproveita este contexto
function temPlaca(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return false
  const placa = String(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))
  return !/swiftshader|llvmpipe|software|basic render/i.test(placa)
}

export function Instrumentos() {
  const { tema, t } = usePreferencias()
  const canvas = useRef<HTMLCanvasElement>(null)
  const temaAtual = useRef(tema)
  const palco = useRef<Palco>(null)
  const [estado, setEstado] = useState<'carregando' | 'pronto' | 'falhou'>('carregando')
  const [escolhido, setEscolhido] = useState<NomeInstrumento>('gaita')

  // O 3D vem em um arquivo separado e só depois do primeiro desenho da página, para o texto aparecer antes
  useEffect(() => {
    let saiu = false
    new Promise((segue) => requestAnimationFrame(() => setTimeout(segue)))
      .then(async () => {
        if (saiu || !canvas.current) return
        if (!temPlaca(canvas.current)) return setEstado('falhou')
        const { montaPalco } = await import('./palco')
        if (saiu || !canvas.current) return
        palco.current = montaPalco(canvas.current)
        palco.current.pinta(temaAtual.current)
        await palco.current.troca('gaita')
        if (saiu) return
        setEstado('pronto')
        void palco.current.adianta().catch(() => {})
      })
      .catch(() => !saiu && setEstado('falhou'))
    return () => {
      saiu = true
      palco.current?.desmonta()
      palco.current = null
    }
  }, [])

  useEffect(() => {
    temaAtual.current = tema
    palco.current?.pinta(tema)
  }, [tema])

  const vizinho = (passo: number) => nomes[(nomes.indexOf(escolhido) + passo + nomes.length) % nomes.length]
  const escolhe = (nome: NomeInstrumento) => {
    setEscolhido(nome)
    void palco.current?.troca(nome)
  }
  // Arrastar para o lado troca de instrumento, sem tocar a nota de onde o dedo parou
  const inicio = useRef<number>(undefined)
  const arrastou = useRef(false)
  const solta = (e: PointerEvent) => {
    if (inicio.current === undefined) return
    const andou = e.clientX - inicio.current
    inicio.current = undefined
    if (Math.abs(andou) < ARRASTO) return
    arrastou.current = true
    escolhe(vizinho(andou < 0 ? 1 : -1))
  }

  const [nome, dica] = t.inicio.instrumentos[escolhido]
  const foto = (qual: NomeInstrumento) => `/instrumentos/${qual}-${tema}.webp`
  return (
    <section
      aria-roledescription="carousel"
      aria-label={t.inicio.escolhaInstrumento}
      className="relative overflow-x-clip"
      onKeyDown={(e) => {
        const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
        if (passo) escolhe(vizinho(passo))
      }}
    >
      <div
        className="relative mx-auto h-[clamp(300px,46vw,min(640px,54svh))] w-[min(1200px,100%)] touch-pan-y"
        onPointerDown={(e) => {
          inicio.current = e.clientX
          arrastou.current = false
        }}
        onPointerUp={solta}
        onPointerCancel={() => (inicio.current = undefined)}
        onClickCapture={(e) => arrastou.current && e.nativeEvent.stopImmediatePropagation()}
      >
        {[-1, 1].map((passo) => (
          <img
            key={vizinho(passo)}
            src={foto(vizinho(passo))}
            alt=""
            fetchPriority="low"
            draggable={false}
            width={852}
            height={571}
            className={`surge pointer-events-none absolute top-[27%] w-[clamp(190px,30vw,420px)] opacity-30 ${passo < 0 ? 'left-[-22%] md:left-[-7%]' : 'right-[-22%] md:right-[-7%]'}`}
          />
        ))}
        {/* A foto segura o lugar até o 3D ficar pronto, e fica no lugar dele em aparelho sem placa de vídeo */}
        {estado !== 'pronto' && <img key={escolhido} fetchPriority="high" className="absolute inset-0 size-full object-contain" src={foto(escolhido)} alt={estado === 'falhou' ? nome : ''} draggable={false} width={852} height={571} />}
        {estado !== 'falhou' && (
          <canvas
            ref={canvas}
            role="img"
            aria-label={`${nome} 3D. ${dica}`}
            className={`relative block size-full cursor-pointer transition-[opacity,scale] duration-700 ${estado === 'pronto' ? '' : 'scale-90 opacity-0'}`}
          />
        )}
      </div>
      <div className="flex items-center justify-center gap-3 px-3 pb-9">
        <button type="button" className={`${estiloSeta} md:left-[calc(50%-min(25vw,360px))]`} aria-label={t.inicio.anterior} title={t.inicio.anterior} onClick={() => escolhe(vizinho(-1))}><ChevronLeft size={26} /></button>
        <div className="w-[min(300px,60vw)]" aria-live="polite">
          <b className="block text-2xl font-extrabold tracking-tight">{nome}</b>
          <p className="mt-0.5 min-h-11 text-[15px] leading-snug text-suave">{estado !== 'falhou' && dica}</p>
        </div>
        <button type="button" className={`${estiloSeta} md:right-[calc(50%-min(25vw,360px))]`} aria-label={t.inicio.proximo} title={t.inicio.proximo} onClick={() => escolhe(vizinho(1))}><ChevronRight size={26} /></button>
      </div>
    </section>
  )
}
