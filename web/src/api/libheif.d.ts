// O pacote não traz os tipos desta versão, que roda sem WebAssembly
declare module 'libheif-js/libheif/libheif.js' {
  type Imagem = { get_width(): number; get_height(): number; display(destino: ImageData, pronto: (imagem: ImageData | null) => void): void }
  const libheif: () => { HeifDecoder: new () => { decode(dados: Uint8Array): Imagem[] } }
  export default libheif
}
