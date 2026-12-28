import { useSearchParams } from 'react-router'

// Os atalhos do painel abrem a tela já com o formulário: /caixa?novo=1
export function useNovo() {
  const [busca, setBusca] = useSearchParams()
  return [busca.has('novo'), () => setBusca({}, { replace: true })] as const
}
