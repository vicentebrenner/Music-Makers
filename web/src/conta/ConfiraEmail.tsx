import { Mail, MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../api/cliente'
import { Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { PaginaConta, VoltarParaEntrar } from './PaginaConta'

// O servidor manda no máximo um por minuto para cada pessoa
const ESPERA = 60

export function VejaSpam() {
  const { t } = usePreferencias()
  return <p className="mt-3 flex items-center gap-2.5 rounded-lg bg-aba px-4 py-3 text-left text-[15px] leading-snug font-bold text-tinta"><Mail size={20} className="shrink-0" aria-hidden="true" /> {t.conta.vejaSpam}</p>
}

type Props = { email: string; titulo: string; texto: string; caminho: string; acabouDeIr?: boolean }

export function ConfiraEmail({ email, titulo, texto, caminho, acabouDeIr }: Props) {
  const { t } = usePreferencias()
  const [falta, setFalta] = useState(acabouDeIr ? ESPERA : 0)
  const [reenviado, setReenviado] = useState(false)
  const esperando = falta > 0
  useEffect(() => {
    if (!esperando) return
    const fim = Date.now() + ESPERA * 1000
    const relogio = setInterval(() => setFalta(Math.max(0, Math.round((fim - Date.now()) / 1000))), 1000)
    return () => clearInterval(relogio)
  }, [esperando])

  return (
    <PaginaConta
      canto={<VoltarParaEntrar />}
      Icone={MailCheck}
      titulo={titulo}
      texto={
        <>
          <b className="block text-lg break-words text-tinta">{email}</b>
          <p className="mt-2">{texto}</p>
          <VejaSpam />
        </>
      }
    >
      <Formulario
        botao={esperando ? `${t.conta.reenviarEm} ${falta} s` : t.conta.reenviar}
        desligado={esperando}
        enviar={async () => {
          await api('POST', caminho, { email })
          setReenviado(true)
          setFalta(ESPERA)
        }}
      />
      {reenviado && <p role="status">{t.conta.reenviado}</p>}
    </PaginaConta>
  )
}
