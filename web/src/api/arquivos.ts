import { api, ErroApi, type Arquivo } from './cliente'

// O arquivo vai direto para o armazenamento, sem passar pelo servidor
export async function enviaArquivo(tipo: Arquivo['tipo'], donoId: number, arquivo: File, instrumento?: string) {
  const { id, url } = await api<{ id: number; url: string }>('POST', '/arquivos', {
    tipo, donoId, nome: arquivo.name, formato: arquivo.type, tamanho: arquivo.size, instrumento,
  })
  const resposta = await fetch(url, { method: 'PUT', headers: { 'Content-Type': arquivo.type }, body: arquivo }).catch(() => null)
  if (!resposta?.ok) throw new ErroApi(0)
  await api('PUT', `/arquivos/${id}/pronto`)
}

// Vem do formulário de anexo. O arquivo de todos não leva instrumento
export const TODOS = 'TODOS'
export const enviaDaMusica = (musicaId: number, { tipo, instrumento, arquivo }: Record<string, unknown>) =>
  enviaArquivo(tipo as Arquivo['tipo'], musicaId, arquivo as File, instrumento === TODOS ? undefined : (instrumento as string))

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
