import { Check, Mail, MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, ErroApi } from '../api/cliente'
import { BotaoLink } from '../componentes/Botao'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { PaginaConta } from './PaginaConta'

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

export function Esqueci() {
  const { t } = usePreferencias()
  const [enviadoPara, setEnviadoPara] = useState('')

  if (enviadoPara) {
    return (
      <PaginaConta Icone={MailCheck} titulo={t.conta.confiraEmail} texto={<>{t.conta.seTiverConta} <b className="break-words text-tinta">{enviadoPara}</b>. {t.conta.vejaSpam}</>}>
        <BotaoLink className="justify-center" to="/entrar">{t.conta.voltarEntrar}</BotaoLink>
      </PaginaConta>
    )
  }
  return (
    <PaginaConta voltar titulo={t.conta.esqueci} texto={t.conta.esqueciTexto}>
      <Formulario
        botao={t.conta.enviarLink}
        enviar={async ({ email }) => {
          await api('POST', '/conta/senha/esqueci', { email })
          setEnviadoPara(email)
        }}
      >
        <Campo rotulo={t.conta.email} name="email" type="email" autoComplete="email" />
      </Formulario>
    </PaginaConta>
  )
}

export function Redefinir() {
  const { t } = usePreferencias()
  const token = useToken()
  const [pronto, setPronto] = useState(false)

  if (pronto) {
    return (
      <PaginaConta Icone={Check} titulo={t.conta.senhaTrocada} texto={t.conta.senhaTrocadaTexto}>
        <BotaoLink className="justify-center" to="/entrar">{t.entrar}</BotaoLink>
      </PaginaConta>
    )
  }
  return (
    <PaginaConta voltar titulo={t.conta.novaSenhaTitulo} texto={t.conta.novaSenhaTexto}>
      <Formulario
        botao={t.conta.salvarSenha}
        enviar={async ({ senha, confirma }) => {
          if (senha !== confirma) throw new ErroApi(0, t.conta.senhasDiferentes)
          await api('POST', '/conta/senha/redefinir', { token, novaSenha: senha })
          setPronto(true)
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
  const [pronto, setPronto] = useState(false)

  if (pronto) {
    return (
      <PaginaConta Icone={Check} titulo={t.conta.emailConfirmado} texto={t.conta.emailConfirmadoTexto}>
        <BotaoLink className="justify-center" to="/entrar">{t.entrar}</BotaoLink>
      </PaginaConta>
    )
  }
  return (
    <PaginaConta Icone={Mail} titulo={t.conta.confirmeEmail} texto={t.conta.confirmeEmailTexto}>
      <Formulario
        botao={t.conta.confirmarEmail}
        enviar={async () => {
          await api('POST', '/conta/verificacao', { token })
          setPronto(true)
        }}
      />
    </PaginaConta>
  )
}
