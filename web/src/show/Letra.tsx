import { Minus, Pause, Play, Plus } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { usePreferencias } from '../preferencias/contexto'

const ACORDE = /^\(?[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|[º°+#b\d(),-]|\/[A-G]?)*$/
const ENFEITE = /^(?:[|()%.-]+|\(?\d+x\)?|x\d+|\[[^\]]*\]|\S+:)$/

function deAcordes(linha = '') {
  const partes = linha.trim().split(/\s+/)
  return partes.some((p) => ACORDE.test(p)) && partes.every((p) => ACORDE.test(p) || ENFEITE.test(p))
}

// Cada acorde anda junto com o pedaço da letra embaixo dele, mesmo quando a linha quebra
function Verso({ acordes, letra }: { acordes: string; letra: string }) {
  const nomes = new Map([...acordes.matchAll(/\S+/g)].map((a) => [a.index, a[0]]))
  const pedacos = [...letra.padEnd(acordes.length).matchAll(/\S+ ?| +/g)].map(({ 0: palavra, index }) => {
    const cortes = [0, ...[...nomes.keys()].map((n) => n - index).filter((n) => n > 0 && n < palavra.length), palavra.length]
    const partes = cortes.slice(0, -1).map((corte, i) => (
      <span key={corte} className="inline-block whitespace-pre">
        <b className="block pr-[0.3em] text-entrada">{nomes.get(index + corte) ?? ' '}</b>
        {palavra.slice(corte, cortes[i + 1])}
      </span>
    ))
    return palavra.trim() ? <span key={index} className="inline-block whitespace-nowrap">{partes}</span> : <Fragment key={index}>{partes}</Fragment>
  })
  return <p>{pedacos}</p>
}

function versos(texto: string) {
  const linhas = texto.split(/\r?\n/).map((l) => l.replaceAll('\t', '    '))
  const prontos: ReactNode[] = []
  for (let i = 0; i < linhas.length; i++) {
    const [linha, seguinte] = [linhas[i], linhas[i + 1]]
    if (!deAcordes(linha)) prontos.push(<p key={i} className={`min-h-[1em] whitespace-pre-wrap ${/^\s*\[[^\]]*\]\s*$/.test(linha) ? 'font-bold text-suave' : ''}`}>{linha}</p>)
    else if (seguinte?.trim() && !deAcordes(seguinte)) prontos.push(<Verso key={i++} acordes={linha} letra={seguinte} />)
    else prontos.push(<p key={i} className="font-bold whitespace-pre-wrap text-entrada">{linha}</p>)
  }
  return prontos
}

const TAMANHOS = [1.125, 1.375, 1.75, 2.25, 3]
const VELOCIDADES = [0.5, 0.75, 1, 1.25, 1.5, 2, 3]

// Rola no tempo da música. Sem a duração, em um passo de leitura
export function Letra({ texto, duracao, topo, children }: { texto: string; duracao: number | null; topo: ReactNode; children?: ReactNode }) {
  const { t, idioma } = usePreferencias()
  const area = useRef<HTMLDivElement>(null)
  const [rolando, setRolando] = useState(false)
  const [velocidade, setVelocidade] = useState(2)
  const [tamanho, setTamanho] = useState(() => Number(localStorage.getItem('letra') ?? (innerWidth < 640 ? 1 : 2)))
  const mudaTamanho = (novo: number) => {
    setTamanho(novo)
    localStorage.setItem('letra', String(novo))
  }

  useEffect(() => {
    if (!rolando) return
    const el = area.current!
    let antes = performance.now()
    let onde = el.scrollTop
    let posto = onde
    let quadro = requestAnimationFrame(function passo(agora) {
      const fim = el.scrollHeight - el.clientHeight
      // A tela arredonda a posição; a diferença é o que o dedo rolou
      onde += el.scrollTop - posto + (Math.max(0, agora - antes) / 1000) * VELOCIDADES[velocidade] * (duracao ? fim / duracao : 20)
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
  const ajuste = (menos: string, mais: string, valor: ReactNode, atual: number, ultimo: number, aoMudar: (novo: number) => void) => (
    <div className="flex items-center rounded-full bg-aba">
      <button className="grid h-12 w-11 place-items-center disabled:opacity-25" aria-label={menos} title={menos} disabled={atual === 0} onClick={() => aoMudar(atual - 1)}><Minus size={20} /></button>
      <span className="min-w-7 text-center font-bold tabular-nums">{valor}</span>
      <button className="grid h-12 w-11 place-items-center disabled:opacity-25" aria-label={mais} title={mais} disabled={atual === ultimo} onClick={() => aoMudar(atual + 1)}><Plus size={20} /></button>
    </div>
  )

  return (
    <>
      <div ref={area} role="region" aria-label={t.palco.partes.LETRA} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {topo}
        <div className="my-6 leading-snug font-medium break-words" style={{ fontSize: `${TAMANHOS[tamanho]}rem` }}>{versos(texto)}</div>
        {children}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="inline-flex min-h-12 items-center gap-2 rounded-full bg-destaque px-3.5 font-bold text-destaque-tinta sm:px-4" aria-label={rolando ? t.palco.parar : t.palco.rolar} onClick={rola}>
          {rolando ? <Pause size={20} /> : <Play size={20} />} <span className="max-sm:hidden">{rolando ? t.palco.parar : t.palco.rolar}</span>
        </button>
        {ajuste(t.palco.devagar, t.palco.rapido, `${VELOCIDADES[velocidade].toLocaleString(idioma)}x`, velocidade, VELOCIDADES.length - 1, setVelocidade)}
        {ajuste(t.palco.menor, t.palco.maior, 'A', tamanho, TAMANHOS.length - 1, mudaTamanho)}
      </div>
    </>
  )
}
