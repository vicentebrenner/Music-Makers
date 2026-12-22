import { QueryClient, useQuery } from '@tanstack/react-query'
import { api, ErroApi } from './cliente'

export const memoria = new QueryClient({ defaultOptions: { queries: { retry: (vezes, erro) => vezes < 1 && !(erro instanceof ErroApi && erro.status === 404), networkMode: 'offlineFirst' }, mutations: { networkMode: 'offlineFirst' } } })

export function useBusca<T>(caminho: string | null) {
  const { data, error, refetch } = useQuery({ queryKey: [caminho], queryFn: () => api<T>('GET', caminho!), enabled: caminho !== null })
  return { dados: data, falhou: error !== null, sumiu: error instanceof ErroApi && error.status === 404, recarrega: refetch }
}
