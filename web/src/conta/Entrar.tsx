import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api, ErroApi, type Usuario } from '../api/cliente'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoGoogle } from './BotaoGoogle'
import { ConfiraEmail } from './ConfiraEmail'
import { useSessao } from './contexto'
import { OutraPagina, PaginaConta } from './PaginaConta'
import { sessaoCaiu } from './volta'

export function Entrar() {
  const { t } = usePreferencias()
  const { entra } = useSessao()
  const [semConfirmar, setSemConfirmar] = useState('')
  // Quem acabou de confirmar o e-mail já chega com ele escrito
  const { state } = useLocation() as { state: { email?: string } | null }
  const [email, setEmail] = useState(state?.email ?? '')

  if (semConfirmar) return <ConfiraEmail email={semConfirmar} titulo={t.conta.faltaConfirmar} texto={t.conta.linkNoCadastro} caminho="/conta/verificacao/reenviar" />

  return (
    <PaginaConta titulo={t.conta.entrarTitulo} texto={sessaoCaiu() && t.conta.sessaoCaiu} canto={<OutraPagina pergunta={t.conta.semConta} para="/cadastro" nome={t.criarConta} />}>
      <BotaoGoogle antes />
      <Formulario
        botao={t.entrar}
        enviar={async ({ senha }) => {
          try {
            entra(await api<Usuario>('POST', '/sessao', { email, senha }))
          } catch (erro) {
            if (!(erro instanceof ErroApi && erro.status === 403)) throw erro
            setSemConfirmar(email)
          }
        }}
      >
        <Campo rotulo={t.conta.email} name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Campo
          rotulo={t.conta.senha}
          name="senha"
          type="password"
          autoComplete="current-password"
          aoLado={<Link className="text-[15px] font-semibold text-suave hover:underline" to="/esqueci" state={{ email }}>{t.conta.esqueci}</Link>}
        />
      </Formulario>
    </PaginaConta>
  )
}
