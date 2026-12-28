import { QueryClient, useQuery } from '@tanstack/react-query'
import { api, ErroApi } from './cliente'

// Não existe, ou é de outra pessoa: tentar de novo não resolve
const semResposta = (erro: Error | null) => erro instanceof ErroApi && [400, 403, 404].includes(erro.status)

export const memoria = new QueryClient({ defaultOptions: { queries: { retry: (vezes, erro) => vezes < 1 && !semResposta(erro), networkMode: 'offlineFirst' }, mutations: { networkMode: 'offlineFirst' } } })

export function useBusca<T>(caminho: string | null) {
  const { data, error, refetch } = useQuery({ queryKey: [caminho], queryFn: () => api<T>('GET', caminho!), enabled: caminho !== null })
  return { dados: data, falhou: error !== null, sumiu: semResposta(error), recarrega: refetch }
}
