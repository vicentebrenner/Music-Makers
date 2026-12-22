import { useState } from 'react'
import { Link } from 'react-router'
import { api, ErroApi, type Usuario } from '../api/cliente'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoDemo } from './BotaoDemo'
import { BotaoGoogle } from './BotaoGoogle'
import { ConfiraEmail } from './ConfiraEmail'
import { useSessao } from './contexto'
import { OutraPagina, PaginaConta } from './PaginaConta'

export function Entrar() {
  const { t } = usePreferencias()
  const { entra } = useSessao()
  const [semConfirmar, setSemConfirmar] = useState('')

  if (semConfirmar) return <ConfiraEmail email={semConfirmar} titulo={t.conta.faltaConfirmar} texto={t.conta.linkNoCadastro} />

  return (
    <PaginaConta
      titulo={t.conta.entrarTitulo}
      texto={t.conta.entrarTexto}
    >
      <Formulario
        botao={t.entrar}
        enviar={async ({ email, senha }) => {
          try {
            entra(await api<Usuario>('POST', '/sessao', { email, senha }))
          } catch (erro) {
            if (!(erro instanceof ErroApi && erro.status === 403)) throw erro
            setSemConfirmar(email)
          }
        }}
      >
        <Campo rotulo={t.conta.email} name="email" type="email" autoComplete="email" />
        <Campo rotulo={t.conta.senha} name="senha" type="password" autoComplete="current-password" />
        <Link className="justify-self-start py-1 font-semibold underline" to="/esqueci">{t.conta.esqueci}</Link>
      </Formulario>
      <BotaoGoogle />
      <BotaoDemo />
      <OutraPagina pergunta={t.conta.semConta} para="/cadastro" nome={t.criarConta} />
    </PaginaConta>
  )
}
