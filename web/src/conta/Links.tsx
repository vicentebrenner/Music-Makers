import { Check, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { api, ErroApi, type Usuario } from '../api/cliente'
import { BotaoLink } from '../componentes/Botao'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { ConfiraEmail, VejaSpam } from './ConfiraEmail'
import { useSessao } from './contexto'
import { PaginaConta, VoltarParaEntrar } from './PaginaConta'
import { destino, doCadastro, esqueceCadastro } from './volta'

// Lê o token do link do e-mail e o tira do endereço, para não ficar no histórico
function useToken() {
  const [token] = useState(() => new URLSearchParams(location.hash.slice(1)).get('token') ?? '')
  useEffect(() => {
    history.replaceState(history.state, '', location.pathname)
    // Outro link aberto na mesma aba só muda o #, então a página precisa recomeçar
    const recomeca = () => location.reload()
    addEventListener('hashchange', recomeca)
    return () => removeEventListener('hashchange', recomeca)
  }, [])
  return token
}

function useEntrou() {
  const { entra } = useSessao()
  const vai = useNavigate()
  return (usuario: Usuario) => {
    entra(usuario)
    void vai(destino(usuario.pronto), { replace: true })
  }
}

export function Esqueci() {
  const { t } = usePreferencias()
  // O e-mail já digitado em Entrar vem pela navegação, e não pelo endereço
  const { state } = useLocation() as { state: { email?: string } | null }
  const [enviadoPara, setEnviadoPara] = useState('')

  if (enviadoPara) return <ConfiraEmail acabouDeIr email={enviadoPara} titulo={t.conta.confiraEmail} texto={t.conta.seTiverConta} caminho="/conta/senha/esqueci" />
  return (
    <PaginaConta canto={<VoltarParaEntrar />} titulo={t.conta.recuperar} texto={<>{t.conta.esqueciTexto}<VejaSpam /></>}>
      <Formulario
        botao={t.conta.enviarLink}
        enviar={async ({ email }) => {
          await api('POST', '/conta/senha/esqueci', { email })
          setEnviadoPara(email)
        }}
      >
        <Campo rotulo={t.conta.email} name="email" type="email" autoComplete="email" defaultValue={state?.email} />
      </Formulario>
    </PaginaConta>
  )
}

export function Redefinir() {
  const { t } = usePreferencias()
  const token = useToken()
  const entrou = useEntrou()

  if (!token) {
    return (
      <PaginaConta Icone={Mail} canto={<VoltarParaEntrar />} titulo={t.conta.linkVencido} texto={t.conta.senhaSemLink}>
        <BotaoLink className="justify-center" to="/esqueci">{t.conta.pedirOutro}</BotaoLink>
      </PaginaConta>
    )
  }
  return (
    <PaginaConta canto={<VoltarParaEntrar />} titulo={t.conta.novaSenhaTitulo} texto={t.conta.novaSenhaTexto}>
      <Formulario
        botao={t.conta.salvarSenha}
        enviar={async ({ senha, confirma }) => {
          if (senha !== confirma) throw new ErroApi(0, t.conta.senhasDiferentes)
          entrou(await api<Usuario>('POST', '/conta/senha/redefinir', { token, novaSenha: senha }))
        }}
      >
        <Campo rotulo={t.conta.novaSenha} dica={t.conta.dicaSenha} name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
        <Campo rotulo={t.conta.confirmaSenha} name="confirma" type="password" autoComplete="new-password" maxLength={72} />
      </Formulario>
      <Link className="justify-self-center py-1 font-semibold underline" to="/esqueci">{t.conta.pedirOutro}</Link>
    </PaginaConta>
  )
}

export function Verificar() {
  const { t } = usePreferencias()
  const token = useToken()
  const entrou = useEntrou()
  const [confirmado, setConfirmado] = useState('')
  const [vencido, setVencido] = useState(false)

  if (vencido) {
    return (
      <PaginaConta Icone={Mail} titulo={t.conta.linkVencido} texto={t.conta.linkVencidoTexto}>
        <BotaoLink className="justify-center" to="/entrar">{t.entrar}</BotaoLink>
      </PaginaConta>
    )
  }
  if (confirmado) {
    return (
      <PaginaConta Icone={Check} titulo={t.conta.emailConfirmado} texto={t.conta.emailConfirmadoTexto}>
        <BotaoLink className="justify-center" to="/entrar" state={{ email: confirmado }}>{t.entrar}</BotaoLink>
      </PaginaConta>
    )
  }
  return (
    <PaginaConta Icone={Mail} titulo={t.conta.confirmeEmail} texto={t.conta.confirmeEmailTexto}>
      <Formulario
        botao={t.conta.confirmarEmail}
        enviar={async () => {
          try {
            const { email, usuario } = await api<{ email: string; usuario: Usuario | null }>('POST', '/conta/verificacao', { token, email: doCadastro() })
            esqueceCadastro()
            if (usuario) entrou(usuario)
            else setConfirmado(email)
          } catch (erro) {
            if (!(erro instanceof ErroApi && erro.status === 400)) throw erro
            setVencido(true)
          }
        }}
      />
    </PaginaConta>
  )
}
