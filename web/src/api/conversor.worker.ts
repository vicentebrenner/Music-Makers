import libheif from 'libheif-js/libheif/libheif.js'
import * as UTIF from 'utif2'

const tiff = (bytes: Uint8Array) => (bytes[0] === 0x49 && bytes[1] === 0x49) || (bytes[0] === 0x4d && bytes[1] === 0x4d)

function abreTiff(dados: ArrayBuffer) {
  const [pagina] = UTIF.decode(dados)
  UTIF.decodeImage(dados, pagina)
  return new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(pagina)), pagina.width, pagina.height)
}

function abreHeic(dados: ArrayBuffer) {
  const [imagem] = new (libheif().HeifDecoder)().decode(new Uint8Array(dados))
  const pronta = new ImageData(imagem.get_width(), imagem.get_height())
  return new Promise<ImageData | null>((responde) => imagem.display(pronta, responde))
}

// Responde com os pontos da imagem, ou nada se não for nenhum dos dois
onmessage = async ({ data }: MessageEvent<ArrayBuffer>) => {
  try {
    postMessage(await (tiff(new Uint8Array(data)) ? abreTiff(data) : abreHeic(data)))
  } catch {
    postMessage(null)
  }
}
