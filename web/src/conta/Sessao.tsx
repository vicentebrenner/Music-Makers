import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router'
import { api, type Usuario } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { usePreferencias } from '../preferencias/contexto'
import { ContextoSessao, useSessao } from './contexto'
import { desligaNotificacoes } from '../painel/push'
import { volta } from './volta'

export function Sessao({ children }: { children: ReactNode }) {
  const { idioma } = usePreferencias()
  const [usuario, setUsuario] = useState<Usuario | null>()
  const entrou = useRef(false)

  const entra = (novo: Usuario) => {
    entrou.current = true
    setUsuario(novo)
  }

  const esquece = () => {
    // Só quem tinha entrado deixa algo na memória; para o visitante, limpar apagaria a página que está abrindo
    if (entrou.current) memoria.clear()
    entrou.current = false
    setUsuario(null)
  }

  const atualiza = () => api<Usuario | null>('GET', '/sessao').then((atual) => (atual ? entra(atual) : esquece()))

  const sai = async () => {
    await desligaNotificacoes()
    await api('DELETE', '/sessao')
    esquece()
  }

  useEffect(() => {
    atualiza().catch(esquece)
    addEventListener('sessao-expirada', esquece)
    return () => removeEventListener('sessao-expirada', esquece)
    // oxlint-disable-next-line react/exhaustive-deps -- só ao abrir o site
  }, [])

  // A conta guarda o idioma para os e-mails e as notificações
  useEffect(() => {
    if (!usuario || usuario.demonstracao || usuario.idioma === idioma) return
    api('PUT', '/conta/preferencias', { idioma })
      .then(() => setUsuario((atual) => atual && { ...atual, idioma }))
      .catch(() => {})
  }, [usuario, idioma])

  return <ContextoSessao value={{ usuario, entra, atualiza, sai }}>{children}</ContextoSessao>
}

// Só aparece se demorar: no plano grátis o servidor dorme sem acesso
function Abrindo() {
  const { t } = usePreferencias()
  return <p role="status" className="aparece-depois grid min-h-svh place-items-center px-6 text-center text-xl font-bold">{t.abrindo}</p>
}

export function SoComConta() {
  const { usuario } = useSessao()
  if (usuario === undefined) return <Abrindo />
  return usuario ? <Outlet /> : <Navigate to="/entrar" replace />
}

export function SoSemConta() {
  const { usuario } = useSessao()
  if (usuario === undefined) return <Abrindo />
  return usuario ? <Navigate to={usuario.pronto ? volta() : '/comeco'} replace /> : <Outlet />
}
