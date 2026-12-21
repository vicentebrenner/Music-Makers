import { useEffect, useRef, useState } from 'react'
import { usePreferencias } from '../../preferencias/contexto'
import type { GaitaMontada } from './monta'
import { tocaNota } from './som'

export function Gaita() {
  const { tema, t } = usePreferencias()
  const canvas = useRef<HTMLCanvasElement>(null)
  const temaAtual = useRef(tema)
  const gaita = useRef<GaitaMontada>(null)
  const [estado, setEstado] = useState<'carregando' | 'pronta' | 'falhou'>('carregando')

  // O 3D vem em um arquivo separado, para o texto aparecer antes
  useEffect(() => {
    let saiu = false
    import('./monta')
      .then(({ montaGaita }) => {
        if (saiu || !canvas.current) return
        gaita.current = montaGaita(canvas.current, tocaNota)
        gaita.current.pinta(temaAtual.current)
        setEstado('pronta')
      })
      .catch(() => !saiu && setEstado('falhou'))
    return () => {
      saiu = true
      gaita.current?.desmonta()
      gaita.current = null
    }
  }, [])

  useEffect(() => {
    temaAtual.current = tema
    gaita.current?.pinta(tema)
  }, [tema])

  const tamanho = 'mx-auto block h-[clamp(330px,46vw,min(640px,68svh))] w-[min(1200px,100%)]'
  if (estado === 'falhou') return <img className={`${tamanho} object-contain`} src={`/gaita-${tema}.webp`} alt="Music Makers" />
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={t.inicio.gaita}
      className={`${tamanho} cursor-pointer touch-manipulation transition-[opacity,scale] duration-700 ${estado === 'pronta' ? '' : 'scale-90 opacity-0'}`}
    />
  )
}
