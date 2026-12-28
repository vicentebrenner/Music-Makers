import { Guitar, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { api, ErroApi, type TipoConta } from '../api/cliente'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { MarcaTermos } from '../termos/Aceite'
import { BotaoGoogle } from './BotaoGoogle'
import { ConfiraEmail } from './ConfiraEmail'
import { OutraPagina, PaginaConta } from './PaginaConta'

export function Cadastro() {
  const { t, idioma } = usePreferencias()
  const [tipo, setTipo] = useState<TipoConta>()
  const [enviadoPara, setEnviadoPara] = useState('')

  if (enviadoPara) return <ConfiraEmail acabouDeIr email={enviadoPara} titulo={t.conta.confiraEmail} texto={t.conta.enviamosPara} caminho="/conta/verificacao/reenviar" />

  return (
    <PaginaConta titulo={t.conta.cadastroTitulo} passo={1} canto={<OutraPagina pergunta={t.conta.jaTemConta} para="/entrar" nome={t.entrar} />}>
      <BotaoGoogle antes />
      <Formulario
        botao={t.criarConta}
        enviar={async ({ nome, email, senha, confirma }) => {
          if (senha !== confirma) throw new ErroApi(0, t.conta.senhasDiferentes)
          await api('POST', '/conta', { nome, email, senha, tipoUsuario: tipo, idioma, aceitaTermos: true })
          setEnviadoPara(email)
        }}
      >
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="mb-1.5 font-semibold">{t.conta.voceE}</legend>
          {([['GESTOR', UsersRound], ['MUSICO', Guitar]] as const).map(([opcao, Icone]) => (
            <label
              key={opcao}
              className="grid cursor-pointer justify-items-center gap-2 rounded-2xl border-2 border-transparent bg-aba p-3.5 text-center font-bold transition-colors group-data-tentou/form:has-invalid:border-erro-tinta has-checked:bg-botao has-checked:text-botao-tinta has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#3f8cff]"
            >
              <input className="sr-only" required type="radio" name="tipo" checked={tipo === opcao} onChange={() => setTipo(opcao)} />
              <Icone size={26} />
              {t.conta.tipos[opcao]}
            </label>
          ))}
        </fieldset>
        <Campo rotulo={t.conta.nome} name="nome" autoComplete="name" maxLength={255} />
        <Campo rotulo={t.conta.email} name="email" type="email" autoComplete="email" />
        <Campo rotulo={t.conta.senha} dica={t.conta.dicaSenha} name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
        <Campo rotulo={t.conta.repitaSenha} name="confirma" type="password" autoComplete="new-password" maxLength={72} />
        <MarcaTermos />
      </Formulario>
    </PaginaConta>
  )
}
