import { Ban, Bell, CalendarDays, Check, Download, KeyRound, LogOut, ScrollText, UserX } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { api, ErroApi } from '../api/cliente'
import { Erro } from '../componentes/Aviso'
import { Confirma } from '../componentes/Confirma'
import { Escolha } from '../componentes/Escolha'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Opcao } from '../componentes/Opcao'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { EntrarComGoogle } from '../conta/BotaoGoogle'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Bloqueados } from './Bloqueados'
import { LinkCalendario } from './LinkCalendario'
import { Notificacoes } from './Notificacoes'
import { religaNotificacoes } from './push'

const Cartao = ({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) => (
  <section className="flex flex-col rounded-[28px] bg-aba p-5">
    <h2 className="text-2xl">{titulo}</h2>
    <p className="mt-2 mb-4 text-[15px] text-suave">{texto}</p>
    <div className="mt-auto">{children}</div>
  </section>
)

type ProvaProps = { rotulo: string; temSenha: boolean; credential?: string; aoConfirmar: (credential: string) => void }

// A senha ou, para quem não tem ou não lembra, entrar de novo pelo Google
function ProvaDono({ rotulo, temSenha, credential, aoConfirmar }: ProvaProps) {
  const { t } = usePreferencias()
  if (credential) return <p role="status" className="flex items-center gap-2 font-semibold text-entrada"><Check size={20} /> {t.config.confirmado}</p>
  return (
    <>
      {temSenha && <Campo rotulo={rotulo} name="senha" type="password" autoComplete="current-password" />}
      <EntrarComGoogle envia={async (nova) => aoConfirmar(nova)} semGoogle={!temSenha && <Erro texto={t.formulario.semConexao} />}>
        <p className="text-[15px] text-wrap text-suave">{temSenha && `${t.config.semSenha} `}{t.config.confirmeGoogle}</p>
      </EntrarComGoogle>
    </>
  )
}

export function Configuracoes() {
  const { t, temaEscolhido, idiomaEscolhido, escolheTema, escolheIdioma } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const [salvos, setSalvos] = useState(0)
  const [janela, setJanela] = useState<'notificacoes' | 'calendario' | 'senha' | 'dados' | 'bloqueados' | 'sair' | 'excluir'>()
  const [credential, setCredential] = useState<string>()
  const fecha = () => {
    setJanela(undefined)
    setCredential(undefined)
  }
  if (!usuario) return null
  const nomeSenha = usuario.senhaPropria ? t.config.trocarSenha : t.config.criarSenha

  return (
    <>
      <Titulo texto={t.painel.configuracoes} descricao={t.config.sobre} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Cartao titulo={t.config.tema} texto={t.config.temaTexto}>
          <Escolha className="bg-fundo" rotulo={t.config.tema} atual={temaEscolhido} opcoes={[['sistema', t.config.sistema], ['claro', t.config.claro], ['escuro', t.config.escuro]]} aoEscolher={escolheTema} />
        </Cartao>
        <Cartao titulo={t.config.idioma} texto={t.config.idiomaTexto}>
          <Escolha className="bg-fundo" rotulo={t.config.idioma} atual={idiomaEscolhido} opcoes={[['sistema', t.config.sistema], ['pt-BR', 'Português'], ['en', 'English']]} aoEscolher={escolheIdioma} />
        </Cartao>
        <Opcao Icone={Bell} nome={t.config.notificacoes} texto={t.config.notificacoesResumo} aoClicar={() => setJanela('notificacoes')} />
        <Opcao Icone={CalendarDays} nome={t.config.calendario} texto={t.config.calendarioResumo} aoClicar={() => setJanela('calendario')} />
        <Opcao Icone={KeyRound} nome={nomeSenha} texto={usuario.senhaPropria ? t.config.senhaResumo : t.config.criarSenhaResumo} aoClicar={() => setJanela('senha')} />
        <Opcao Icone={Download} nome={t.config.dados} texto={t.config.dadosResumo} aoClicar={() => setJanela('dados')} />
        <Opcao Icone={Ban} nome={t.bloqueio.lista} texto={t.bloqueio.listaResumo} aoClicar={() => setJanela('bloqueados')} />
        <Opcao Icone={ScrollText} nome={t.termos.titulo} texto={t.termos.regras} para="/termos" />
      </div>

      <h2 className="mt-12 text-2xl">{t.config.conta}</h2>
      <p className="mt-2 mb-4 break-all text-suave">{usuario.email}</p>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Opcao Icone={LogOut} nome={t.painel.sair} aoClicar={() => setJanela('sair')} />
        <Opcao perigo Icone={UserX} nome={t.config.excluir} aoClicar={() => setJanela('excluir')} />
      </div>

      {janela === 'notificacoes' && (
        <Janela titulo={t.config.notificacoes} aoFechar={fecha}>
          <p className="mb-5 text-wrap text-suave">{t.config.notificacoesTexto}</p>
          <Notificacoes />
        </Janela>
      )}
      {janela === 'calendario' && (
        <Janela titulo={t.config.calendario} aoFechar={fecha}>
          <p className="mb-5 text-wrap text-suave">{t.config.calendarioTexto}</p>
          <LinkCalendario />
        </Janela>
      )}
      {janela === 'senha' && (
        <Janela titulo={nomeSenha} aoFechar={fecha}>
          <p className="mb-5 text-wrap text-suave">{t.config.senhaTexto}</p>
          <Formulario
            botao={nomeSenha}
            enviar={async ({ senha, novaSenha, confirma }) => {
              if (novaSenha !== confirma) throw new ErroApi(0, t.conta.senhasDiferentes)
              await api('PUT', '/conta/senha', { senhaAtual: senha, credential, novaSenha })
              await atualiza()
              void religaNotificacoes()
              setSalvos((n) => n + 1)
              fecha()
            }}
          >
            <ProvaDono rotulo={t.config.senhaAtual} temSenha={usuario.senhaPropria} credential={credential} aoConfirmar={setCredential} />
            <Campo rotulo={t.conta.novaSenha} dica={t.conta.dicaSenha} name="novaSenha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
            <Campo rotulo={t.conta.confirmaSenha} name="confirma" type="password" autoComplete="new-password" maxLength={72} />
          </Formulario>
        </Janela>
      )}
      {janela === 'dados' && (
        <Janela titulo={t.config.dados} aoFechar={fecha}>
          <p className="mb-5 text-wrap text-suave">{t.config.dadosTexto}</p>
          <div className="grid gap-3">
            <a className={`${estiloBotao} justify-center`} href="/api/conta/dados" download><Download size={18} /> {t.config.baixarDados}</a>
            <Link className={`${estiloLeve} min-h-12 bg-aba`} to="/privacidade">{t.config.verPrivacidade}</Link>
          </div>
        </Janela>
      )}
      {janela === 'bloqueados' && (
        <Janela titulo={t.bloqueio.lista} aoFechar={fecha}>
          <Bloqueados />
        </Janela>
      )}
      {janela === 'sair' && <Confirma titulo={t.painel.sairTitulo} texto={t.painel.sairTexto} botao={t.painel.sair} enviar={sai} aoFechar={fecha} />}
      {janela === 'excluir' && (
        <Janela titulo={t.config.excluir} aoFechar={fecha}>
          <p className="mb-5 text-wrap">{t.config.excluirTexto}</p>
          <Formulario
            perigo
            botao={t.config.excluirDeVez}
            enviar={async ({ senha }) => {
              await api('DELETE', `/usuarios/${usuario.id}`, { senha, credential })
              await atualiza()
            }}
          >
            <ProvaDono rotulo={t.conta.senha} temSenha={usuario.senhaPropria} credential={credential} aoConfirmar={setCredential} />
          </Formulario>
        </Janela>
      )}
      <Salvo vezes={salvos} />
    </>
  )
}
