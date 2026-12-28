import { Ban } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Confirma } from '../componentes/Confirma'
import { useSessao } from '../conta/contexto'
import { guardaVolta } from '../conta/volta'
import { usePreferencias } from '../preferencias/contexto'

type Props = { origem: 'MUSICO' | 'BANDA' | 'VAGA' | 'CONVITE' | 'CANDIDATURA'; alvo: string | number; nome: string; className: string; pagina?: string; depois?: () => void }

export function Bloquear({ origem, alvo, nome, className, pagina, depois }: Props) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const [confirmando, setConfirmando] = useState(false)
  const pessoa = origem === 'MUSICO' || origem === 'CANDIDATURA'
  const dentro = <><Ban size={16} aria-hidden="true" /> {pessoa ? t.bloqueio.pessoa : t.bloqueio.banda}</>
  // Bloquear é da conta: quem está sem ela entra e volta para a página
  if (usuario === null && pagina) return <Link className={className} to="/entrar" onClick={() => guardaVolta(pagina)}>{dentro}</Link>
  if (!usuario || usuario.demonstracao) return null
  return (
    <>
      <button className={className} onClick={() => setConfirmando(true)}>{dentro}</button>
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
