import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api/cliente'
import { Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { PaginaConta } from './PaginaConta'

export function ConfiraEmail({ email, titulo, texto }: { email: string; titulo: string; texto: string }) {
  const { t } = usePreferencias()
  const [reenviado, setReenviado] = useState(false)
  return (
    <PaginaConta voltar Icone={MailCheck} titulo={titulo} texto={<>{texto} <b className="break-words text-tinta">{email}</b>. {t.conta.vejaSpam}</>}>
      <Formulario
        botao={t.conta.reenviar}
        enviar={async () => {
          await api('POST', '/conta/verificacao/reenviar', { email })
          setReenviado(true)
        }}
      />
      {reenviado && <p role="status">{t.conta.reenviado}</p>}
    </PaginaConta>
  )
}
