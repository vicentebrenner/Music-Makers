import { keepPreviousData, QueryClient, useQuery } from '@tanstack/react-query'
import { api, ErroApi } from './cliente'

// Não existe, ou é de outra pessoa: tentar de novo não resolve
const semResposta = (erro: Error | null) => erro instanceof ErroApi && [400, 403, 404].includes(erro.status)

export const memoria = new QueryClient({ defaultOptions: { queries: { retry: (vezes, erro) => vezes < 1 && !semResposta(erro), networkMode: 'offlineFirst' }, mutations: { networkMode: 'offlineFirst' } } })

// Outra pessoa salvou antes: busca o que mudou, para quando a janela for aberta de novo
export function buscaSeMudou(erro: unknown): never {
  if (erro instanceof ErroApi && erro.status === 409) void memoria.invalidateQueries()
  throw erro
}

// Mantem: ao mudar o filtro, o que estava na tela fica até a resposta nova chegar, em vez de sumir e voltar
export function useBusca<T>(caminho: string | null, mantem = false) {
  const { data, error, refetch, isPaused, isPlaceholderData: trocando } = useQuery({ queryKey: [caminho], queryFn: () => api<T>('GET', caminho!), enabled: caminho !== null, placeholderData: mantem ? keepPreviousData : undefined })
  // Sem internet, a segunda tentativa fica parada e o erro não chega
  return { dados: data, falhou: error !== null || (isPaused && (data === undefined || trocando)), sumiu: semResposta(error), recarrega: refetch, trocando }
}
