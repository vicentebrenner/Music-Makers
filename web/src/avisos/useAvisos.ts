import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { api, type Aviso } from '../api/cliente'
import { memoria } from '../api/useBusca'

const chave = ['/avisos']
export const recarregaAvisos = () => memoria.invalidateQueries({ queryKey: chave })

// Pergunta de tempos em tempos, e só com a aba na frente
export function useAvisos(ligado: boolean) {
  const { data } = useQuery({
    queryKey: chave,
    queryFn: () => api<{ naoLidos: number; avisos: Aviso[] }>('GET', '/avisos'),
    enabled: ligado,
    refetchInterval: 20_000,
    refetchOnWindowFocus: 'always',
  })
  const ultimo = data && (data.avisos[0]?.id ?? 0)
  const visto = useRef<number>(undefined)
  // Aviso novo quer dizer que algo mudou: a tela aberta se atualiza junto
  useEffect(() => {
    if (visto.current !== undefined && ultimo !== undefined && ultimo > visto.current) {
      void memoria.invalidateQueries({ predicate: (q) => q.queryKey[0] !== chave[0] })
    }
    visto.current = ultimo ?? visto.current
  }, [ultimo])
  return data
}
