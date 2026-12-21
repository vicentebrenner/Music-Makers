import { api, ErroApi, type Arquivo } from './cliente'

// O arquivo vai direto para o armazenamento, sem passar pelo servidor
export async function enviaArquivo(tipo: Arquivo['tipo'], donoId: number, arquivo: File) {
  const { id, url } = await api<{ id: number; url: string }>('POST', '/arquivos', {
    tipo, donoId, nome: arquivo.name, formato: arquivo.type, tamanho: arquivo.size,
  })
  const resposta = await fetch(url, { method: 'PUT', headers: { 'Content-Type': arquivo.type }, body: arquivo }).catch(() => null)
  if (!resposta?.ok) throw new ErroApi(0)
  await api('PUT', `/arquivos/${id}/pronto`)
}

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
