import { useState } from 'react'
import { Link } from 'react-router'
import { api, type TipoConta } from '../api/cliente'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoGoogle } from './BotaoGoogle'
import { ConfiraEmail } from './ConfiraEmail'
import { PaginaConta } from './PaginaConta'

export function Cadastro() {
  const { t, tema, idioma } = usePreferencias()
  const [tipo, setTipo] = useState<TipoConta>('GESTOR')
  const [enviadoPara, setEnviadoPara] = useState('')

  if (enviadoPara) return <ConfiraEmail email={enviadoPara} titulo={t.conta.confiraEmail} texto={t.conta.enviamosPara} />

  return (
    <PaginaConta
      titulo={t.conta.cadastroTitulo}
      texto={<>{t.conta.jaTemConta} <Link className="font-bold text-tinta underline" to="/entrar">{t.entrar}</Link></>}
    >
      <Formulario
        botao={t.criarConta}
        enviar={async ({ nome, email, senha }) => {
          await api('POST', '/conta', { nome, email, senha, tipoUsuario: tipo, tema, idioma })
          setEnviadoPara(email)
        }}
      >
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-1.5 font-semibold">{t.conta.voceE}</legend>
          {(['GESTOR', 'MUSICO'] as const).map((opcao) => (
            <label
              key={opcao}
              className="cursor-pointer rounded-2xl bg-aba p-4 transition-colors has-checked:bg-botao has-checked:text-botao-tinta has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#3f8cff]"
            >
              <input className="sr-only" type="radio" name="tipo" checked={tipo === opcao} onChange={() => setTipo(opcao)} />
              <b className="block">{t.conta.tipos[opcao][0]}</b>
              <span className="text-[15px] leading-snug">{t.conta.tipos[opcao][1]}</span>
            </label>
          ))}
        </fieldset>
        <Campo rotulo={t.conta.nome} name="nome" autoComplete="name" maxLength={255} />
        <Campo rotulo={t.conta.email} name="email" type="email" autoComplete="email" />
        <Campo rotulo={t.conta.senha} dica={t.conta.dicaSenha} name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
      </Formulario>
      <BotaoGoogle tipoUsuario={tipo} />
      <Link className="mt-6 block text-[15px] text-suave underline" to="/privacidade">{t.conta.privacidade}</Link>
    </PaginaConta>
  )
}
