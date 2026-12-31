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
  const lugares = [...nomes.keys()]
  // Com espaço até o próximo acorde, este passa por cima da palavra seguinte em vez de abrir um buraco no verso.
  // Letra de acorde é mais larga que a do verso, por isso o dobro
  const avanca = (onde: number) => (lugares.find((n) => n > onde) ?? Infinity) - onde > nomes.get(onde)!.length * 2
  // No fim da linha não há palavra seguinte: o verso guarda à direita (em) o que o acorde passa
  let sobra = 0
  const pedacos = [...letra.padEnd(acordes.length).matchAll(/\S+ ?| +/g)].map(({ 0: palavra, index }) => {
    const cortes = [0, ...[...nomes.keys()].map((n) => n - index).filter((n) => n > 0 && n < palavra.length), palavra.length]
    const partes = cortes.slice(0, -1).map((corte, i) => {
      const nome = nomes.get(index + corte)
      const passa = !!nome && !!palavra.trim() && avanca(index + corte)
      if (passa) sobra = Math.max(sobra, nome.length * 0.65 - (cortes[i + 1] - corte) * 0.35)
      return (
        <span key={corte} className="inline-block whitespace-pre">
          <b className={`block text-entrada ${passa ? 'w-px' : 'pr-[0.3em]'}`}>{nome ?? ' '}</b>
          {palavra.slice(corte, cortes[i + 1])}
        </span>
      )
    })
    return palavra.trim() ? <span key={index} className="inline-block whitespace-nowrap">{partes}</span> : <Fragment key={index}>{partes}</Fragment>
  })
  return <p style={{ paddingRight: `${sobra}em` }}>{pedacos}</p>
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
