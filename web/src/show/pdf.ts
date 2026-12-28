import { PDFDocument, rgb, StandardFonts, type PDFFont } from 'pdf-lib'

export type Papel = {
  banda: { nome: string; detalhe: string; contato: string; foto?: string | null }
  titulo: string
  emitido: string
  destinatario?: string
  // No recibo, a frase que declara o pagamento
  declaracao?: string
  linhas: [rotulo: string, valor: string][]
  valor: [rotulo: string, valor: string]
  textos: [titulo: string, texto: string][]
  assina?: string[]
}

const LARGURA = 595
const ALTURA = 842
const MARGEM = 48
const UTIL = LARGURA - MARGEM * 2
const ESCURO = rgb(0.09, 0.094, 0.11)
const SUAVE = rgb(0.36, 0.37, 0.41)
const CLARO = rgb(0.933, 0.937, 0.957)
const BRANCO = rgb(1, 1, 1)

// A foto redonda, já com a cor da faixa em volta
async function redonda(foto: string) {
  const imagem = new Image()
  imagem.src = `/api/publico/fotos/${foto}.jpg`
  await imagem.decode()
  const lado = 360
  const tela = Object.assign(document.createElement('canvas'), { width: lado, height: lado })
  const desenho = tela.getContext('2d')!
  desenho.fillStyle = '#17181c'
  desenho.fillRect(0, 0, lado, lado)
  desenho.arc(lado / 2, lado / 2, lado / 2, 0, Math.PI * 2)
  desenho.clip()
  const menor = Math.min(imagem.width, imagem.height)
  desenho.drawImage(imagem, (imagem.width - menor) / 2, (imagem.height - menor) / 2, menor, menor, 0, 0, lado, lado)
  return tela.toDataURL('image/jpeg', 0.9)
}

export async function fazPdf(papel: Papel) {
  const pdf = await PDFDocument.create()
  pdf.setTitle(`${papel.titulo} - ${papel.banda.nome}`)
  pdf.setCreator('Music Makers')
  const normal = await pdf.embedFont(StandardFonts.Helvetica)
  const forte = await pdf.embedFont(StandardFonts.HelveticaBold)
  const letras = new Set(normal.getCharacterSet())
  // Emoji e outros alfabetos não existem nesta fonte e fariam o PDF falhar
  const limpa = (texto: string) => [...texto.normalize('NFC').replace(/\s/g, ' ')].filter((l) => letras.has(l.codePointAt(0)!)).join('')

  let pagina = pdf.addPage([LARGURA, ALTURA])
  let y = ALTURA - 150

  const quebra = (texto: string, fonte: PDFFont, tamanho: number, largura: number) =>
    texto.split(/\r?\n/).flatMap((paragrafo) => {
      const linhas = ['']
      for (const palavra of limpa(paragrafo).split(' ')) {
        const junto = `${linhas.at(-1)} ${palavra}`.trim()
        if (fonte.widthOfTextAtSize(junto, tamanho) <= largura) {
          linhas[linhas.length - 1] = junto
          continue
        }
        // Palavra maior que a linha: corta onde couber
        let resto = palavra
        if (!linhas.at(-1)) linhas.pop()
        while (fonte.widthOfTextAtSize(resto, tamanho) > largura) {
          let cabe = resto.length - 1
          while (fonte.widthOfTextAtSize(resto.slice(0, cabe), tamanho) > largura) cabe--
          linhas.push(resto.slice(0, cabe))
          resto = resto.slice(cabe)
        }
        linhas.push(resto)
      }
      return linhas
    })
  const cabe = (altura: number) => {
    if (y - altura >= 70) return
    pagina = pdf.addPage([LARGURA, ALTURA])
    y = ALTURA - MARGEM
  }
  const escreve = (texto: string, { fonte = normal, tamanho = 12, cor = ESCURO, x = MARGEM, largura = UTIL } = {}) => {
    for (const linha of quebra(texto, fonte, tamanho, largura)) {
      cabe(tamanho * 1.45)
      y -= tamanho * 1.45
      pagina.drawText(linha, { x, y, size: tamanho, font: fonte, color: cor })
    }
  }

  pagina.drawRectangle({ x: 0, y, width: LARGURA, height: 150, color: ESCURO })
  const foto = papel.banda.foto && (await redonda(papel.banda.foto).catch(() => null))
  if (foto) pagina.drawImage(await pdf.embedJpg(foto), { x: MARGEM, y: y + 30, width: 90, height: 90 })
  const x = foto ? MARGEM + 112 : MARGEM
  const largura = LARGURA - MARGEM - x
  const nome = quebra(papel.banda.nome, forte, 24, largura).slice(0, 2)
  const resumo = [papel.banda.detalhe, papel.banda.contato].filter(Boolean).map((l) => quebra(l, normal, 11, largura)[0])
  let topo = y + 75 + (nome.length * 28 + resumo.length * 17) / 2
  for (const linha of nome) pagina.drawText(linha, { x, y: (topo -= 28) + 6, size: 24, font: forte, color: BRANCO })
  for (const linha of resumo) pagina.drawText(linha, { x, y: (topo -= 17) + 3, size: 11, font: normal, color: rgb(0.78, 0.78, 0.82) })

  y -= 24
  escreve(papel.titulo, { fonte: forte, tamanho: 26 })
  y -= 4
  escreve(papel.emitido, { cor: SUAVE, tamanho: 11 })
  if (papel.destinatario) {
    y -= 10
    escreve(papel.destinatario, { fonte: forte, tamanho: 13 })
  }
  if (papel.declaracao) {
    y -= 14
    escreve(papel.declaracao, { tamanho: 13 })
  }

  y -= 20
  cabe(76)
  y -= 76
  pagina.drawRectangle({ x: MARGEM, y, width: UTIL, height: 76, color: CLARO })
  pagina.drawText(limpa(papel.valor[0]), { x: MARGEM + 20, y: y + 50, size: 11, font: normal, color: SUAVE })
  pagina.drawText(limpa(papel.valor[1]), { x: MARGEM + 20, y: y + 18, size: 26, font: forte, color: ESCURO })

  y -= 12
  for (const [rotulo, valor] of papel.linhas) {
    y -= 8
    cabe(20)
    pagina.drawText(limpa(rotulo), { x: MARGEM, y: y - 17.4, size: 11, font: normal, color: SUAVE })
    escreve(valor, { fonte: forte, x: MARGEM + 110, largura: UTIL - 110 })
  }
  for (const [titulo, texto] of papel.textos) {
    y -= 20
    cabe(50)
    escreve(titulo, { fonte: forte, tamanho: 13 })
    y -= 2
    escreve(texto)
  }
  if (papel.assina) {
    cabe(130)
    y -= 80
    pagina.drawLine({ start: { x: MARGEM, y }, end: { x: MARGEM + 260, y }, thickness: 1, color: ESCURO })
    y -= 4
    for (const linha of papel.assina) escreve(linha)
  }
  for (const p of pdf.getPages()) p.drawText('musicmakers.vicentebrenner.com', { x: MARGEM, y: 36, size: 9, font: normal, color: SUAVE })
  return pdf.save()
}
