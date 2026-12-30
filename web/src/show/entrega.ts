import { baixa } from '../caixa/dinheiro'

// No celular abre o compartilhar do aparelho; no computador baixa. Responde se foi entregue
export async function entrega(arquivo: File) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] })
      return true
    } catch (e) {
      // Desistiu de mandar. Outro erro: baixa
      if ((e as Error).name === 'AbortError') return false
    }
  }
  baixa(arquivo.name, arquivo)
  return true
}
