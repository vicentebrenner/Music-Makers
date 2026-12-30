import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb, type PDFFont } from 'pdf-lib'
import enderecoForte from './fontes/figtree-forte.ttf?url'
import enderecoNormal from './fontes/figtree-normal.ttf?url'

export type Papel = {
  banda: { nome: string; detalhe: string; contato: string; foto?: string | null }
  cor: string
  tipo: string
  // Ao lado do nome da banda: número, validade, dia em que foi feita
  canto: string[]
  titulo: string
  destinatario?: string[]
  // No recibo, a frase que declara o pagamento
  declaracao?: string
  linhas: [rotulo: string, valor: string][]
  valor?: [rotulo: string, valor: string]
  aoLado?: [rotulo: string, valor: string][]
  textos: [titulo: string, texto: string][]
  // Uma lista de linhas para cada assinatura
  assinam?: string[][]
  // Letra dos itens. O setlist é lido de longe
  letra?: number
  pagina: string
}

const LARGURA = 595
const ALTURA = 842
const MARGEM = 56
const UTIL = LARGURA - MARGEM * 2
const ESCURO = rgb(0.09, 0.094, 0.11)
const SUAVE = rgb(0.36, 0.37, 0.41)
const CLARO = rgb(0.949, 0.953, 0.961)
const LINHA = rgb(0.85, 0.86, 0.88)

// A foto redonda, com o resto transparente. Sem foto, a mesma silhueta do app
async function redonda(foto?: string | null) {
  const lado = 360
  const tela = Object.assign(document.createElement('canvas'), { width: lado, height: lado })
  const desenho = tela.getContext('2d')!
  desenho.arc(lado / 2, lado / 2, lado / 2, 0, Math.PI * 2)
  desenho.clip()
  const imagem = new Image()
  if (foto) imagem.src = `/api/publico/fotos/${foto}.jpg`
  if (foto && (await imagem.decode().then(() => true, () => false))) {
    const menor = Math.min(imagem.width, imagem.height)
    desenho.drawImage(imagem, (imagem.width - menor) / 2, (imagem.height - menor) / 2, menor, menor, 0, 0, lado, lado)
  } else {
    desenho.fillStyle = '#dcdfe6'
    desenho.fillRect(0, 0, lado, lado)
    desenho.scale(lado / 48, lado / 48)
    desenho.fillStyle = '#8d93a1'
    desenho.fill(new Path2D('M15.5 18.5a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M7 48c0-11 7-17 17-17s17 6 17 17z'))
  }
  return tela.toDataURL('image/png')
}

const baixaFonte = async (endereco: string) => {
  const resposta = await fetch(endereco)
  if (!resposta.ok) throw new Error('fonte')
  return resposta.arrayBuffer()
}

export async function fazPdf(papel: Papel) {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  pdf.setTitle(`${papel.titulo} - ${papel.banda.nome}`)
  pdf.setCreator('Music Makers')
  const [normal, forte] = await Promise.all([enderecoNormal, enderecoForte].map(async (e) => pdf.embedFont(await baixaFonte(e))))
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(papel.cor.slice(i, i + 2), 16) / 255)
  const COR = rgb(r, g, b)
  const letras = new Set(normal.getCharacterSet())
  // Emoji e outros alfabetos não existem nesta fonte e fariam o PDF falhar
  const limpa = (texto: string) => [...texto.normalize('NFC').replace(/\s/g, ' ')].filter((l) => letras.has(l.codePointAt(0)!)).join('')

  let pagina = pdf.addPage([LARGURA, ALTURA])
  let y = ALTURA - 46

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

  const direita = (texto: string, altura: number, { fonte = normal, tamanho = 11, cor = SUAVE, fim = LARGURA - MARGEM } = {}) =>
    pagina.drawText(limpa(texto), { x: fim - fonte.widthOfTextAtSize(limpa(texto), tamanho), y: altura, size: tamanho, font: fonte, color: cor })
  const risco = (grossura: number, cor = LINHA, x = MARGEM, largura = UTIL) =>
    pagina.drawLine({ start: { x, y }, end: { x: x + largura, y }, thickness: grossura, color: cor })

  // Alto da folha: a banda de um lado, o tipo e o número do outro
  pagina.drawImage(await pdf.embedPng(await redonda(papel.banda.foto)), { x: MARGEM, y: y - 60, width: 60, height: 60 })
  const x = MARGEM + 76
  const nome = quebra(papel.banda.nome, forte, 18, UTIL - 76 - 150).slice(0, 2)
  const resumo = [papel.banda.detalhe, papel.banda.contato].filter(Boolean).map((l) => quebra(l, normal, 11, UTIL - 76 - 150)[0])
  let topo = y - 30 + (nome.length * 22 + resumo.length * 15) / 2
  for (const linha of nome) pagina.drawText(linha, { x, y: (topo -= 22) + 5, size: 18, font: forte, color: ESCURO })
  for (const linha of resumo) pagina.drawText(linha, { x, y: (topo -= 15) + 3, size: 11, font: normal, color: SUAVE })
  direita(papel.tipo, y - 16, { fonte: forte, tamanho: 13, cor: COR })
  papel.canto.forEach((linha, i) => direita(linha, y - 33 - i * 15))
  y -= 76
  risco(2.5, COR)

  y -= 14
  escreve(papel.titulo, { fonte: forte, tamanho: 24 })
  papel.destinatario?.forEach((linha, i) => {
    y -= i ? 0 : 4
    escreve(linha, i ? { cor: SUAVE, tamanho: 11 } : { tamanho: 13 })
  })
  if (papel.declaracao) {
    y -= 8
    escreve(papel.declaracao, { tamanho: 13 })
  }

  y -= 16
  for (const [rotulo, valor] of papel.linhas) {
    const linhas = quebra(valor, forte, 12, UTIL - 130)
    cabe(linhas.length * 17 + 14)
    y -= 7
    pagina.drawText(limpa(rotulo), { x: MARGEM, y: y - 13, size: 11, font: normal, color: SUAVE })
    for (const linha of linhas) direita(linha, (y -= 17) + 4, { fonte: forte, tamanho: 12, cor: ESCURO })
    y -= 7
    risco(0.75)
  }

  if (papel.valor) {
    const { valor, aoLado = [] } = papel
    const alto = Math.max(84, aoLado.length * 18 + 32)
    y -= 22
    cabe(alto)
    y -= alto
    pagina.drawRectangle({ x: MARGEM, y, width: UTIL, height: alto, color: CLARO })
    pagina.drawRectangle({ x: MARGEM, y, width: 3, height: alto, color: COR })
    pagina.drawText(limpa(valor[0]), { x: MARGEM + 22, y: y + alto / 2 + 14, size: 11, font: normal, color: SUAVE })
    pagina.drawText(limpa(valor[1]), { x: MARGEM + 22, y: y + alto / 2 - 18, size: 26, font: forte, color: ESCURO })
    aoLado.forEach(([rotulo, valor], i) => {
      const altura = y + alto / 2 + (aoLado.length / 2 - i) * 18 - 13
      const fim = LARGURA - MARGEM - 18
      direita(valor, altura, { fonte: forte, cor: ESCURO, fim })
      direita(rotulo, altura, { fim: fim - forte.widthOfTextAtSize(valor, 11) - 6 })
    })
  }

  const tamanho = papel.letra ?? 12
  for (const [titulo, texto] of papel.textos) {
    y -= 18
    cabe(50)
    escreve(titulo, { fonte: forte, tamanho: 14 })
    y -= 3
    const itens = texto.split(/\r?\n/).filter((l) => l.trim())
    itens.forEach((item, i) => {
      if (itens.length === 1) return escreve(item, { tamanho })
      cabe(tamanho * 3)
      pagina.drawText(`${i + 1}.`, { x: MARGEM, y: y - tamanho * 1.45, size: tamanho, font: forte, color: COR })
      escreve(item, { x: MARGEM + tamanho * 1.85, largura: UTIL - tamanho * 1.85, tamanho })
      y -= tamanho / 6
    })
  }

  // As assinaturas ficam no pé da folha
  if (papel.assinam) {
    const { assinam } = papel
    const metade = (UTIL - 36) / 2
    cabe(85)
    y = Math.min(y - 50, 150)
    assinam.forEach((linhas, i) => {
      const inicio = MARGEM + i * (metade + 36)
      risco(1, ESCURO, inicio, metade)
      let baixo = y - 1
      linhas.forEach((texto, n) => {
        const fonte = n ? normal : forte
        for (const linha of quebra(texto, fonte, 11, metade)) pagina.drawText(linha, { x: inicio, y: (baixo -= 15), size: 11, font: fonte, color: n ? SUAVE : ESCURO })
      })
    })
  }
  const paginas = pdf.getPages()
  paginas.forEach((p, i) => {
    p.drawText('musicmakers.vicentebrenner.com', { x: MARGEM, y: 34, size: 9, font: normal, color: SUAVE })
    const numero = `${papel.pagina} ${i + 1}/${paginas.length}`
    p.drawText(numero, { x: LARGURA - MARGEM - normal.widthOfTextAtSize(numero, 9), y: 34, size: 9, font: normal, color: SUAVE })
  })
  return pdf.save()
}
