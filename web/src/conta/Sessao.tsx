import { useEffect, useState, type ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router'
import { api, type Usuario } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { usePreferencias } from '../preferencias/contexto'
import { ContextoSessao, useSessao } from './contexto'

export function Sessao({ children }: { children: ReactNode }) {
  const { tema, idioma, escolheTema, escolheIdioma } = usePreferencias()
  const [usuario, setUsuario] = useState<Usuario | null>()

  // Tema e idioma da conta valem mais que os do navegador
  const entra = (novo: Usuario) => {
    if (novo.tema) escolheTema(novo.tema)
    if (novo.idioma) escolheIdioma(novo.idioma)
    setUsuario(novo)
  }

  const esquece = () => {
    memoria.clear()
    setUsuario(null)
  }

  const atualiza = () => api<Usuario | null>('GET', '/sessao').then((atual) => (atual ? entra(atual) : esquece()))

  const sai = async () => {
    await api('DELETE', '/sessao')
    esquece()
  }

  useEffect(() => {
    atualiza().catch(esquece)
    addEventListener('sessao-expirada', esquece)
    return () => removeEventListener('sessao-expirada', esquece)
    // oxlint-disable-next-line react/exhaustive-deps -- só ao abrir o site
  }, [])

  useEffect(() => {
    if (!usuario || (usuario.tema === tema && usuario.idioma === idioma)) return
    api('PUT', '/conta/preferencias', { tema, idioma })
      .then(() => setUsuario((atual) => atual && { ...atual, tema, idioma }))
      .catch(() => {})
  }, [usuario, tema, idioma])

  return <ContextoSessao value={{ usuario, entra, atualiza, sai }}>{children}</ContextoSessao>
}

export function SoComConta() {
  const { usuario } = useSessao()
  if (usuario === undefined) return null
  return usuario ? <Outlet /> : <Navigate to="/entrar" replace />
}

export function SoSemConta() {
  const { usuario } = useSessao()
  if (usuario === undefined) return null
  return usuario ? <Navigate to="/painel" replace /> : <Outlet />
}
