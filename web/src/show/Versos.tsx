import { Fragment, type ReactNode } from 'react'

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

// Os acordes ficam em destaque, cada um em cima da sua sílaba
export function Versos({ texto }: { texto: string }) {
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
