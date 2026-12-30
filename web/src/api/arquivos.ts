import { api, ErroApi, type Arquivo } from './cliente'
import { preparaAnexo } from './imagem'

// O nome do tipo muda de um navegador para outro, e às vezes nem vem
const AUDIOS: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', aac: 'audio/aac' }
const formatoDe = (arquivo: File) => AUDIOS[arquivo.name.split('.').at(-1)!.toLowerCase()] ?? arquivo.type
export const ehAudio = (arquivo?: File) => arquivo !== undefined && formatoDe(arquivo).startsWith('audio/')

// O arquivo vai direto para o armazenamento, sem passar pelo servidor
export async function enviaArquivo(tipo: Arquivo['tipo'], donoId: number, original: File, naoAbriu: string, instrumento?: string) {
  const arquivo = await preparaAnexo(original, naoAbriu)
  const formato = formatoDe(arquivo)
  const { id, url } = await api<{ id: number; url: string }>('POST', '/arquivos', {
    tipo, donoId, nome: arquivo.name, formato, tamanho: arquivo.size, instrumento,
  })
  const resposta = await fetch(url, { method: 'PUT', headers: { 'Content-Type': formato }, body: arquivo }).catch(() => null)
  if (!resposta?.ok) throw new ErroApi(0)
  await api('PUT', `/arquivos/${id}/pronto`)
}

// Vem do formulário de anexo. O arquivo de todos não leva instrumento
export const TODOS = 'TODOS'
export const enviaDaMusica = (musicaId: number, { tipo, instrumento, arquivo }: Record<string, unknown>, naoAbriu: string) =>
  ehAudio(arquivo as File) ? enviaArquivo('AUDIO', musicaId, arquivo as File, naoAbriu) : enviaArquivo(tipo as Arquivo['tipo'], musicaId, arquivo as File, naoAbriu, instrumento === TODOS ? undefined : (instrumento as string))

export async function abreArquivo(id: number) {
  // A aba precisa nascer no clique, senão o navegador bloqueia
  const aba = open('', '_blank')
  try {
    const { url } = await api<{ url: string }>('GET', `/arquivos/${id}`)
    if (!aba) return location.assign(url)
    aba.opener = null
    aba.location.href = url
  } catch (e) {
    aba?.close()
    throw e
  }
}
