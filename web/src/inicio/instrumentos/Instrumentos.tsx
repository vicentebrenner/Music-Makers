import { useEffect, useRef, useState } from 'react'
import { usePreferencias } from '../../preferencias/contexto'
import type { NomeInstrumento, Palco } from './palco'

const nomes: NomeInstrumento[] = ['gaita', 'bateria', 'violao', 'guitarra']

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

  const tamanho = 'mx-auto block h-[clamp(330px,46vw,min(640px,64svh))] w-[min(1200px,100%)]'
  if (estado === 'falhou') return <img className={`${tamanho} object-contain`} src={`/gaita-${tema}.webp`} alt="Music Makers" />
  const [nome, dica] = t.inicio.instrumentos[escolhido]
  return (
    <>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${nome} 3D. ${dica}`}
        className={`${tamanho} cursor-pointer touch-manipulation transition-[opacity,scale] duration-700 ${estado === 'pronto' ? '' : 'scale-90 opacity-0'}`}
      />
      <div role="group" aria-label={t.inicio.escolhaInstrumento} className="mx-auto flex max-w-[94vw] flex-wrap justify-center gap-2 px-3">
        {nomes.map((n) => (
          <button
            key={n}
            className="min-h-11 rounded-full bg-aba px-4 font-bold transition-colors aria-pressed:bg-destaque aria-pressed:text-destaque-tinta sm:px-5"
            aria-pressed={n === escolhido}
            onClick={() => {
              setEscolhido(n)
              void palco.current?.troca(n)
            }}
          >
            {t.inicio.instrumentos[n][0]}
          </button>
        ))}
      </div>
      <p className="mt-4 px-4 pb-9 text-[15px] text-suave" aria-live="polite">{dica}</p>
    </>
  )
}
