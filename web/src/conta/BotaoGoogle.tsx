import { useEffect, useRef, useState, type ReactNode } from 'react'
import { api, ErroApi, type Usuario } from '../api/cliente'
import { Erro } from '../componentes/Aviso'
import { usePreferencias } from '../preferencias/contexto'
import { abreAdmin } from './abreAdmin'
import { lembraConta, useSessao } from './contexto'

type Google = {
  accounts: {
    id: {
      initialize: (opcoes: { client_id: string; callback: (resposta: { credential: string }) => void }) => void
      renderButton: (lugar: HTMLElement, opcoes: object) => void
    }
  }
}

// Identificador público do app no Google, não é segredo
const CLIENTE = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '327030723105-jcbvbrnbfifl4huo24cd1upqva3h54k7.apps.googleusercontent.com'

let carregando: Promise<Google> | undefined
let aoReceber: (credential: string) => void
const carrega = () =>
  (carregando ??= new Promise((pronto, falhou) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onload = () => {
      const { google } = window as unknown as { google: Google }
      google.accounts.id.initialize({ client_id: CLIENTE, callback: ({ credential }) => aoReceber(credential) })
      pronto(google)
    }
    script.onerror = () => {
      carregando = undefined
      falhou(new Error('Google indisponível'))
    }
    document.head.append(script)
  }))

export function BotaoGoogle({ antes }: { antes?: boolean }) {
  const { idioma, t } = usePreferencias()
  const { entra } = useSessao()
  return (
    <EntrarComGoogle embaixo={antes} envia={async (credential) => {
      const usuario = await api<Usuario>('POST', '/sessao/google', { credential, idioma })
      if (!usuario.admin) return entra(usuario)
      lembraConta(true)
      await abreAdmin()
    }}>
      <div className="flex items-center gap-4 text-[15px] text-suave before:h-px before:flex-1 before:bg-current before:opacity-30 after:h-px after:flex-1 after:bg-current after:opacity-30">
        {t.conta.ou}
      </div>
    </EntrarComGoogle>
  )
}

type Props = { envia: (credential: string) => Promise<void>; semGoogle?: ReactNode; embaixo?: boolean; children?: ReactNode }

export function EntrarComGoogle({ envia, semGoogle, embaixo, children }: Props) {
  const { idioma, t } = usePreferencias()
  const lugar = useRef<HTMLDivElement>(null)
  const [disponivel, setDisponivel] = useState(true)
  const [erro, setErro] = useState('')

  const aoEntrar = async (credential: string) => {
    setErro('')
    try {
      await envia(credential)
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    }
  }
  useEffect(() => {
    aoReceber = aoEntrar
  })

  useEffect(() => {
    let saiu = false
    carrega()
      .then((google) => {
        if (saiu || !lugar.current) return
        lugar.current.replaceChildren()
        google.accounts.id.renderButton(lugar.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: idioma,
          width: Math.min(400, lugar.current.clientWidth),
        })
      })
      .catch(() => !saiu && setDisponivel(false))
    return () => {
      saiu = true
    }
  }, [idioma])

  if (!disponivel) return semGoogle
  return (
    <>
      {!embaixo && children}
      <div ref={lugar} className="flex h-11 justify-center" style={{ colorScheme: 'light' }} />
      <Erro texto={erro} />
      {embaixo && children}
    </>
  )
}
