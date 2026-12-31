import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { agora, diaDe } from '../agenda/datas'
import { api, tenta, type Usuario } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { usePreferencias } from '../preferencias/contexto'
import { Quebrou } from '../componentes/Quebrou'
import { esqueceRascunho } from '../componentes/rascunho'
import { ContextoSessao, lembraConta, pareceLogado, useSessao } from './contexto'
import { desligaNotificacoes, religaNotificacoes } from '../painel/push'
import { destino, esqueceVolta, guardaSeDoEmail, guardaVolta, marcaQueda, volta } from './volta'

export function Sessao({ children }: { children: ReactNode }) {
  const { idioma } = usePreferencias()
  const [usuario, setUsuario] = useState<Usuario | null>()
  const [falhou, setFalhou] = useState(false)
  const entrou = useRef(false)
  const ultima = useRef<number>(undefined)

  const entra = (novo: Usuario) => {
    entrou.current = true
    if (ultima.current !== novo.id) esqueceRascunho()
    ultima.current = novo.id
    setFalhou(false)
    marcaQueda(false)
    lembraConta(true, novo.demonstracao)
    setUsuario(novo)
  }

  const esquece = () => {
    // Só quem tinha entrado deixa algo na memória; para o visitante, limpar apagaria a página que está abrindo
    if (entrou.current) memoria.clear()
    entrou.current = false
    lembraConta(false)
    setUsuario(null)
  }

  // Uma sessão que acabou só aparece no pedido seguinte ou na próxima vez que o site abre
  const caiu = () => {
    marcaQueda(true)
    guardaVolta(location.pathname)
    esquece()
  }

  const atualiza = () =>
    api<Usuario | null>('GET', '/sessao').then((atual) => {
      if (atual) entra(atual)
      else if (!entrou.current && pareceLogado()) caiu()
      else esquece()
    })

  const sai = async () => {
    await desligaNotificacoes()
    await tenta(api('DELETE', '/sessao').then(esquece))
  }

  useEffect(() => {
    // Só a resposta do servidor diz que a sessão acabou. Erro dele não derruba quem estava dentro
    atualiza().catch(() => (pareceLogado() ? setFalhou(true) : esquece()))
    const expirou = () => entrou.current && caiu()
    addEventListener('sessao-expirada', expirou)
    return () => removeEventListener('sessao-expirada', expirou)
    // oxlint-disable-next-line react/exhaustive-deps -- só ao abrir o site
  }, [])

  const id = usuario?.demonstracao ? undefined : usuario?.id
  useEffect(() => {
    if (id) void religaNotificacoes()
  }, [id])

  // Conta que a pessoa usou o app hoje. O app instalado pode ficar dias aberto, por isso confere ao voltar para ele
  useEffect(() => {
    if (!id) return
    let contado = ''
    const conta = () => {
      const hoje = diaDe(agora())
      if (document.hidden || contado === hoje) return
      contado = hoje
      const aparelho = { celular: matchMedia('(pointer: coarse)').matches, instalado: matchMedia('(display-mode: standalone)').matches }
      api('POST', '/conta/acesso', aparelho).catch(() => (contado = ''))
    }
    conta()
    document.addEventListener('visibilitychange', conta)
    return () => document.removeEventListener('visibilitychange', conta)
  }, [id])

  // A conta guarda o idioma para os e-mails e as notificações
  useEffect(() => {
    if (!usuario || usuario.demonstracao || usuario.idioma === idioma) return
    api('PUT', '/conta/preferencias', { idioma })
      .then(() => setUsuario((atual) => atual && { ...atual, idioma }))
      .catch(() => {})
  }, [usuario, idioma])

  return <ContextoSessao value={{ usuario, falhou, entra, atualiza, sai }}>{children}</ContextoSessao>
}

// Só aparece se demorar: no plano grátis o servidor dorme sem acesso
function Abrindo() {
  const { t, tema } = usePreferencias()
  if (useSessao().falhou) return <Quebrou />
  return (
    <div role="status" className="aparece-depois grid min-h-svh place-content-center justify-items-center gap-6 px-6 text-center">
      <img className="balanca w-56" src={`/instrumentos/gaita-${tema}.webp`} alt="" width={852} height={571} />
      <p className="max-w-md text-xl font-bold">{t.abrindo}</p>
    </div>
  )
}

export function SoComConta() {
  const { usuario } = useSessao()
  const { pathname, search } = useLocation()
  useEffect(() => {
    if (usuario === null) guardaSeDoEmail(pathname + search)
    else if (usuario && volta() === pathname + search) esqueceVolta()
  }, [usuario, pathname, search])
  if (usuario === undefined) return <Abrindo />
  return usuario ? <Suspense fallback={<Abrindo />}><Outlet /></Suspense> : <Navigate to="/entrar" replace />
}

export function SoSemConta() {
  const { usuario } = useSessao()
  // Sem sinal de conta neste aparelho, o formulário não espera o servidor acordar
  if (usuario === undefined && pareceLogado()) return <Abrindo />
  return usuario ? <Navigate to={destino(usuario.pronto)} replace /> : <Outlet />
}
