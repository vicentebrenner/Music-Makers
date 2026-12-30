import { ErroApi } from './cliente'

const DIRETO = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const MAIOR_LADO = 3000
const MAXIMO = 10 * 1024 * 1024

// O navegador abre quase tudo. HEIC (iPhone) e TIFF passam por um conversor, que só é baixado quando precisa
export async function abreImagem(arquivo: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(arquivo)
  } catch {
    const conversor = new Worker(new URL('./conversor.worker.ts', import.meta.url), { type: 'module' })
    try {
      const dados = await arquivo.arrayBuffer()
      const imagem = await new Promise<ImageData>((pronto, falhou) => {
        conversor.onmessage = ({ data }: MessageEvent<ImageData | null>) => (data ? pronto(data) : falhou(new Error('Sem imagem')))
        conversor.onerror = () => falhou(new Error('Sem conversor'))
        conversor.postMessage(dados, [dados])
      })
      return await createImageBitmap(imagem)
    } finally {
      conversor.terminate()
    }
  }
}

export const paraJpeg = (tela: HTMLCanvasElement, qualidade: number) =>
  new Promise<Blob>((pronto, falhou) => tela.toBlob((foto) => (foto ? pronto(foto) : falhou(new Error('Sem imagem'))), 'image/jpeg', qualidade))

// O que o servidor não guarda, ou foto grande demais, vira JPG aqui no aparelho
export async function preparaAnexo(arquivo: File, naoAbriu: string) {
  const imagem = arquivo.type.startsWith('image/') || /\.(heic|heif|tiff?|bmp|gif|avif)$/i.test(arquivo.name)
  if (!imagem || (DIRETO.includes(arquivo.type) && arquivo.size <= MAXIMO)) return arquivo
  try {
    const aberta = await abreImagem(arquivo)
    const escala = Math.min(1, MAIOR_LADO / Math.max(aberta.width, aberta.height))
    const tela = Object.assign(document.createElement('canvas'), { width: Math.round(aberta.width * escala), height: Math.round(aberta.height * escala) })
    const pincel = tela.getContext('2d')!
    pincel.fillStyle = '#fff'
    pincel.fillRect(0, 0, tela.width, tela.height)
    pincel.drawImage(aberta, 0, 0, tela.width, tela.height)
    return new File([await paraJpeg(tela, 0.9)], arquivo.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    throw new ErroApi(0, naoAbriu)
  }
}
