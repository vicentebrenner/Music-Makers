import { QueryClient, useQuery } from '@tanstack/react-query'
import { api } from './cliente'

export const memoria = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

export function useBusca<T>(caminho: string | null) {
  const { data, isError, refetch } = useQuery({ queryKey: [caminho], queryFn: () => api<T>('GET', caminho!), enabled: caminho !== null })
  return { dados: data, falhou: isError, recarrega: refetch }
}
