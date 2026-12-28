import { Ban } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Confirma } from '../componentes/Confirma'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

type Props = { origem: 'MUSICO' | 'BANDA' | 'VAGA' | 'CONVITE' | 'CANDIDATURA'; alvo: string | number; nome: string; className: string; depois?: () => void }

export function Bloquear({ origem, alvo, nome, className, depois }: Props) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const [confirmando, setConfirmando] = useState(false)
  if (!usuario || usuario.demonstracao) return null
  const pessoa = origem === 'MUSICO' || origem === 'CANDIDATURA'
  return (
    <>
      <button className={className} onClick={() => setConfirmando(true)}><Ban size={16} aria-hidden="true" /> {pessoa ? t.bloqueio.pessoa : t.bloqueio.banda}</button>
      {confirmando && (
        <Confirma
          perigo
          titulo={`${t.bloqueio.titulo} ${nome}?`}
          texto={pessoa ? t.bloqueio.textoPessoa : t.bloqueio.textoBanda}
          botao={t.bloqueio.bloquear}
          aoFechar={() => setConfirmando(false)}
          enviar={async () => {
            await api('POST', '/bloqueios', { origem, alvo: String(alvo) })
            depois?.()
            void memoria.invalidateQueries()
          }}
        />
      )}
    </>
  )
}
