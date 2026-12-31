import { AArrowDown, AArrowUp, Pause, Play } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { Versos } from './Versos'

const TAMANHOS = [1.125, 1.375, 1.75, 2.25, 3]
// Mais estreita que isto, a coluna quebra os versos
const COLUNA = 400

// A velocidade de cada música fica no aparelho, para já abrir certa no próximo show
const velocidades = (): Record<number, number> => JSON.parse(localStorage.getItem('velocidades') ?? '{}')

type Props = { musicaId: number; texto: string; duracao: number | null; topo: ReactNode; children?: ReactNode }

// Rola no tempo da música. Sem a duração, em um passo de leitura
export function Letra({ musicaId, texto, duracao, topo, children }: Props) {
  const { t, idioma } = usePreferencias()
  const area = useRef<HTMLDivElement>(null)
  const corpo = useRef<HTMLDivElement>(null)
  const [rolando, setRolando] = useState(false)
  const [velocidade, setVelocidade] = useState(() => velocidades()[musicaId] ?? 1)
  // Sem escolha da pessoa, o app acha o tamanho
  const [escolhido, setEscolhido] = useState(() => (localStorage.getItem('letra') ? Number(localStorage.getItem('letra')) : undefined))
  const [forma, setForma] = useState({ tamanho: escolhido ?? 1, colunas: 1, cabe: false })

  // No celular, a letra curta cresce até encher a tela. Em tela larga, a letra vai em duas ou três colunas se assim a música inteira aparecer sem rolar
  useLayoutEffect(() => {
    const el = area.current!
    const letra = corpo.current!
    const arruma = () => {
      const poe = (tamanho: number, colunas: number) => {
        letra.style.fontSize = `${TAMANHOS[tamanho]}rem`
        letra.style.columnCount = String(colunas)
        return { tamanho, colunas, cabe: letra.offsetTop - el.offsetTop + letra.offsetHeight <= el.clientHeight }
      }
      const estreita = el.clientWidth < COLUNA * 2
      const tamanhos = escolhido === undefined ? (estreita ? [2, 1] : [2, 1, 0]) : [escolhido]
      const formas = tamanhos.flatMap((tamanho) => [1, 2, 3].filter((n) => n === 1 || el.clientWidth / n >= COLUNA).map((colunas) => [tamanho, colunas] as const))
      const certa = formas.find(([tamanho, colunas]) => poe(tamanho, colunas).cabe) ?? formas.at(estreita ? -1 : 0)!
      setForma(poe(...certa))
    }
    const olho = new ResizeObserver(arruma)
    olho.observe(el)
    olho.observe(el.firstElementChild!)
    return () => olho.disconnect()
  }, [escolhido, texto])

  useEffect(() => {
    if (!rolando) return
    const el = area.current!
    let antes = performance.now()
    let onde = el.scrollTop
    let posto = onde
    let quadro = requestAnimationFrame(function passo(agora) {
      const fim = el.scrollHeight - el.clientHeight
      // A tela arredonda a posição; a diferença é o que o dedo rolou
      onde += el.scrollTop - posto + (Math.max(0, agora - antes) / 1000) * velocidade * (duracao ? fim / duracao : 20)
      antes = agora
      el.scrollTop = onde
      posto = el.scrollTop
      if (el.scrollTop >= fim - 1) setRolando(false)
      else quadro = requestAnimationFrame(passo)
    })
    return () => cancelAnimationFrame(quadro)
  }, [rolando, velocidade, duracao])

  const rola = () => {
    const el = area.current!
    if (!rolando && el.scrollTop >= el.scrollHeight - el.clientHeight - 1) el.scrollTop = 0
    setRolando(!rolando)
  }
  const mudaVelocidade = (nova: number) => {
    setVelocidade(nova)
    localStorage.setItem('velocidades', JSON.stringify({ ...velocidades(), [musicaId]: nova }))
  }
  const mudaTamanho = (novo: number) => {
    setEscolhido(novo)
    localStorage.setItem('letra', String(novo))
  }
  const estiloTamanho = 'grid size-12 place-items-center disabled:opacity-25'

  return (
    <>
      <div ref={area} role="region" aria-label={t.palco.partes.LETRA} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div>{topo}</div>
        <div ref={corpo} className="my-6 gap-x-10 leading-snug font-medium break-words *:break-inside-avoid"><Versos texto={texto} /></div>
        {children}
      </div>
      <div className="flex items-center gap-3">
        {!forma.cabe && (
          <>
            <button className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-lg bg-destaque px-3.5 font-bold text-destaque-tinta sm:px-4" aria-label={rolando ? t.palco.parar : t.palco.rolar} onClick={rola}>
              {rolando ? <Pause size={20} /> : <Play size={20} />} <span className="max-sm:hidden">{rolando ? t.palco.parar : t.palco.rolar}</span>
            </button>
            <input
              type="range"
              className="h-12 min-w-0 flex-1 cursor-pointer touch-none accent-(--entrada)"
              aria-label={t.palco.velocidade}
              aria-valuetext={`${velocidade.toLocaleString(idioma)}x`}
              title={t.palco.dicaVelocidade}
              min={0.25}
              max={4}
              step={0.05}
              value={velocidade}
              onChange={(e) => mudaVelocidade(Number(e.target.value))}
              onDoubleClick={() => mudaVelocidade(1)}
            />
            <span className="w-13 shrink-0 text-center font-bold tabular-nums" aria-hidden="true">{velocidade.toLocaleString(idioma)}x</span>
          </>
        )}
        <div className="ml-auto flex shrink-0 rounded-lg bg-aba">
          <button className={estiloTamanho} aria-label={t.palco.menor} title={t.palco.menor} disabled={forma.tamanho === 0} onClick={() => mudaTamanho(forma.tamanho - 1)}><AArrowDown size={22} /></button>
          <button className={estiloTamanho} aria-label={t.palco.maior} title={t.palco.maior} disabled={forma.tamanho === TAMANHOS.length - 1} onClick={() => mudaTamanho(forma.tamanho + 1)}><AArrowUp size={22} /></button>
        </div>
      </div>
    </>
  )
}
