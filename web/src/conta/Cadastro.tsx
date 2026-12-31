import { useState } from 'react'
import { api, ErroApi, type TipoConta } from '../api/cliente'
import { Campo, Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'
import { MarcaTermos } from '../termos/Aceite'
import { BotaoGoogle } from './BotaoGoogle'
import { ConfiraEmail } from './ConfiraEmail'
import { OutraPagina, PaginaConta } from './PaginaConta'
import { QuemE } from './QuemE'
import { usePassos } from './usePassos'
import { guardaCadastro, veioDeConvite } from './volta'

export function Cadastro() {
  const { t, idioma } = usePreferencias()
  // Quem veio por um convite entra como músico daquela banda: a primeira pergunta já está respondida
  const [convidado] = useState(veioDeConvite)
  const [tipo, setTipo] = useState<TipoConta | undefined>(convidado ? 'MUSICO' : undefined)
  const [email, setEmail] = useState('')
  const [enviadoPara, setEnviadoPara] = useState('')
  const pulou = convidado ? 1 : 0
  const passos = usePassos(4 - pulou)
  const atual = passos.atual + pulou
  const parte = (n: number) => passos.parte(n - pulou)

  if (enviadoPara) return <ConfiraEmail acabouDeIr email={enviadoPara} titulo={t.conta.confiraEmail} texto={t.conta.enviamosPara} caminho="/conta/verificacao/reenviar" />

  const canto = <OutraPagina pergunta={t.conta.jaTemConta} para="/entrar" nome={t.entrar} />
  if (atual === 0 || !tipo) {
    return (
      <PaginaConta aberta titulo={t.conta.comoUsar} texto={t.inicio.chamada} passos={passos} canto={canto}>
        <QuemE atual={tipo} aoEscolher={(novo) => { setTipo(novo); passos.segue() }} />
      </PaginaConta>
    )
  }
  return (
    <PaginaConta titulo={t.conta.cadastroPerguntas[atual - 1]} texto={atual === 1 && !convidado && t.conta.promessas[tipo]} passos={passos} canto={canto}>
      {atual === 1 && <BotaoGoogle antes />}
      <Formulario
        botao={atual < 3 ? t.termos.continuar : t.criarConta}
        enviar={async ({ nome, senha, confirma }) => {
          if (atual < 3) return passos.segue()
          if (senha !== confirma) throw new ErroApi(0, t.conta.senhasDiferentes)
          await api('POST', '/conta', { nome, email, senha, tipoUsuario: tipo, idioma, aceitaTermos: true })
          guardaCadastro(email)
          setEnviadoPara(email)
        }}
      >
        {/* No passo da senha, o gerenciador de senhas ainda acha o e-mail na página */}
        <div {...parte(1)}><Campo rotulo={t.conta.email} name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div {...parte(2)}><Campo rotulo={t.conta.nome} name="nome" autoComplete="name" maxLength={255} /></div>
        <div {...parte(3)} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
            <Campo rotulo={t.conta.senha} dica={t.conta.dicaSenha} name="senha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
            <Campo rotulo={t.conta.repitaSenha} name="confirma" type="password" autoComplete="new-password" maxLength={72} />
          </div>
          <MarcaTermos />
        </div>
      </Formulario>
    </PaginaConta>
  )
}
