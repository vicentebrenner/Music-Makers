import { Ban, Bell, CalendarDays, Check, Download, Globe, KeyRound, LogOut, Mail, ScrollText } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, ErroApi, type Integrante } from '../api/cliente'
import { useBanda } from '../banda/contexto'
import { Erro } from '../componentes/Aviso'
import { Brasil, EstadosUnidos } from '../componentes/Bandeiras'
import { estiloPequeno } from '../componentes/Compartilhar'
import { Confirma } from '../componentes/Confirma'
import { Escolha } from '../componentes/Escolha'
import { EscolhaTema } from '../componentes/EscolhaTema'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Foto } from '../componentes/Foto'
import { Janela } from '../componentes/Janela'
import { Opcao } from '../componentes/Opcao'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { EntrarComGoogle } from '../conta/BotaoGoogle'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Bloqueados } from './Bloqueados'
import { EscolheEmails } from './EscolheEmails'
import { LinkCalendario } from './LinkCalendario'
import { ModoTeste } from './ModoTeste'
import { Notificacoes } from './Notificacoes'
import { religaNotificacoes } from './push'

const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="mb-10">
    <h2 className="mb-4 text-2xl">{titulo}</h2>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{children}</div>
  </section>
)

const Cartao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="rounded-[28px] bg-aba p-5">
    <h3 className="mb-3 text-lg !leading-snug !font-bold !tracking-normal">{titulo}</h3>
    {children}
  </div>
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

function ExcluirConta({ aoFechar }: { aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { usuario, atualiza } = useSessao()
  const { bandas } = useBanda()
  const [credential, setCredential] = useState<string>()
  // Só vai junto a banda que não tem mais ninguém
  const { data: sozinhas = [], isFetching } = useQuery({
    queryKey: ['sozinhas'],
    queryFn: async () => {
      const minhas = bandas.filter((b) => b.dono).map((b) => b.banda)
      const membros = await Promise.all(minhas.map((b) => api<Integrante[]>('GET', `/bandas/${b.id}/membros`)))
      return minhas.filter((_, i) => membros[i].length === 1)
    },
  })
  return (
    <Janela titulo={t.config.excluir} aoFechar={aoFechar}>
      <p className="mb-5 text-wrap">{t.config.excluirTexto}</p>
      {sozinhas.length > 0 && (
        <div className="mb-5 rounded-2xl bg-aba p-4">
          <p className="text-wrap">{t.config.excluirSozinhas}</p>
          <ul className="mt-2 font-bold break-words">{sozinhas.map((b) => <li key={b.id}>{b.nome}</li>)}</ul>
        </div>
      )}
      <Formulario
        perigo
        botao={t.config.excluirDeVez}
        desligado={isFetching}
        enviar={async ({ senha }) => {
          await api('DELETE', `/usuarios/${usuario!.id}`, { senha, credential, bandas: sozinhas.map((b) => b.id) })
          await atualiza()
        }}
      >
        <ProvaDono rotulo={t.conta.senha} temSenha={usuario!.senhaPropria} credential={credential} aoConfirmar={setCredential} />
      </Formulario>
    </Janela>
  )
}

export function Configuracoes() {
  const { t, idiomaEscolhido, escolheIdioma } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const [salvos, setSalvos] = useState(0)
  // O rodapé dos e-mails da agenda abre direto na escolha
  const [busca, setBusca] = useSearchParams()
  const [janela, setJanela] = useState<'emails' | 'notificacoes' | 'calendario' | 'senha' | 'dados' | 'bloqueados' | 'sair' | 'excluir' | undefined>(busca.has('emails') ? 'emails' : undefined)
  const [credential, setCredential] = useState<string>()
  const fecha = () => {
    setJanela(undefined)
    if (busca.has('emails')) setBusca({}, { replace: true })
    setCredential(undefined)
  }
  if (!usuario) return null
  const nomeSenha = usuario.senhaPropria ? t.config.trocarSenha : t.config.criarSenha

  return (
    <>
      <Titulo texto={t.painel.configuracoes} />
      <Secao titulo={t.config.conta}>
        <div className="flex items-center gap-4 rounded-[28px] bg-aba p-5 lg:col-span-2">
          <Foto foto={usuario.foto} className="size-14" />
          <div className="min-w-0 flex-1">
            <b className="block text-xl leading-tight break-words">{usuario.nome}</b>
            <span className="text-[15px] break-all text-suave">{usuario.email}</span>
          </div>
          <button className={`${estiloPequeno} bg-fundo`} onClick={() => setJanela('sair')}><LogOut size={17} /> {t.painel.sair}</button>
        </div>
      </Secao>
      <Secao titulo={t.config.aparencia}>
        <Cartao titulo={t.config.tema}><EscolhaTema className="bg-fundo" /></Cartao>
        <Cartao titulo={t.config.idioma}>
          <Escolha className="bg-fundo" rotulo={t.config.idioma} atual={idiomaEscolhido} opcoes={[['sistema', t.config.sistema, Globe], ['pt-BR', 'Português', Brasil, 'PT'], ['en', 'English', EstadosUnidos, 'EN']]} aoEscolher={escolheIdioma} />
        </Cartao>
      </Secao>
      <Secao titulo={t.config.avisosECalendario}>
        <Opcao Icone={Bell} nome={t.config.notificacoes} aoClicar={() => setJanela('notificacoes')} />
        <Opcao Icone={Mail} nome={t.config.emails} aoClicar={() => setJanela('emails')} />
        <Opcao Icone={CalendarDays} nome={t.config.calendario} aoClicar={() => setJanela('calendario')} />
      </Secao>
      <Secao titulo={t.config.privacidade}>
        <Opcao Icone={KeyRound} nome={nomeSenha} aoClicar={() => setJanela('senha')} />
        <Opcao Icone={Ban} nome={t.bloqueio.lista} aoClicar={() => setJanela('bloqueados')} />
        <Opcao Icone={Download} nome={t.config.dados} aoClicar={() => setJanela('dados')} />
        <Opcao Icone={ScrollText} nome={t.termos.titulo} para="/termos" />
      </Secao>
      {usuario.admin && <Secao titulo={t.teste.titulo}><ModoTeste /></Secao>}
      <button className="min-h-11 text-[15px] font-semibold text-erro-tinta underline" onClick={() => setJanela('excluir')}>{t.config.excluir}</button>

      {janela === 'notificacoes' && (
        <Janela titulo={t.config.notificacoes} aoFechar={fecha}>
          <p className="mb-5 text-wrap text-suave">{t.config.notificacoesTexto}</p>
          <Notificacoes />
        </Janela>
      )}
      {janela === 'emails' && <Janela titulo={t.config.emails} aoFechar={fecha}><EscolheEmails /></Janela>}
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
      {janela === 'excluir' && <ExcluirConta aoFechar={fecha} />}
      <Salvo vezes={salvos} />
    </>
  )
}
