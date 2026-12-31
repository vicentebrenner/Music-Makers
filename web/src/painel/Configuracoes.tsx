import { Ban, Bell, Check, ChevronRight, Download, FileText, Globe, KeyRound, LogOut, Mail, ScrollText, Star } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api, ErroApi, type Calendario, type Integrante } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Erro } from '../componentes/Aviso'
import { Brasil, EstadosUnidos } from '../componentes/Bandeiras'
import { estiloPequeno } from '../componentes/Compartilhar'
import { Confirma } from '../componentes/Confirma'
import { Escolha } from '../componentes/Escolha'
import { EscolhaTema } from '../componentes/EscolhaTema'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Google } from '../componentes/Google'
import { Foto } from '../componentes/Foto'
import { Janela } from '../componentes/Janela'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { EntrarComGoogle } from '../conta/BotaoGoogle'
import { useSessao } from '../conta/contexto'
import { JanelaFeedback } from '../feedback/Feedback'
import { usePreferencias } from '../preferencias/contexto'
import { Bloqueados } from './Bloqueados'
import { EscolheEmails } from './EscolheEmails'
import { JanelaCalendario } from './LinkCalendario'
import { ModoTeste } from './ModoTeste'
import { Notificacoes } from './Notificacoes'
import { religaNotificacoes } from './push'

const Secao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <section className="mb-10">
    <h2 className="mb-4 text-2xl">{titulo}</h2>
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{children}</div>
  </section>
)

// Uma linha por item, com o estado à direita: dá para saber como está sem abrir
const Lista = ({ children }: { children: ReactNode }) => <div className="divide-y divide-linha overflow-hidden rounded-xl bg-aba lg:col-span-2">{children}</div>

type LinhaProps = { Icone: ComponentType<{ size?: number }>; nome: string; texto?: string; estado?: ReactNode } & ({ aoClicar: () => void } | { para: string } | { href: string })

function Linha({ Icone, nome, texto, estado, ...acao }: LinhaProps) {
  const className = 'flex min-h-15 w-full items-center gap-4 px-5 py-2.5 text-left transition-colors hover:bg-tinta/4'
  const dentro = (
    <>
      <Icone size={20} />
      <span className="min-w-0 flex-1"><span className="block font-semibold break-words">{nome}</span>{texto && <span className="block text-[15px] text-suave">{texto}</span>}</span>
      {estado !== undefined && <span className="shrink-0 text-suave">{estado}</span>}
      <ChevronRight size={18} className="shrink-0 opacity-60" />
    </>
  )
  if ('para' in acao) return <Link to={acao.para} className={className}>{dentro}</Link>
  if ('href' in acao) return <a href={acao.href} className={className}>{dentro}</a>
  return <button type="button" className={className} onClick={acao.aoClicar}>{dentro}</button>
}

const Cartao = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="rounded-xl bg-aba p-5">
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
        <div className="mb-5 rounded-lg bg-aba p-4">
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
  const [busca] = useSearchParams()
  const paraEmails = busca.has('emails')
  useEffect(() => {
    if (paraEmails) document.getElementById('emails')?.scrollIntoView({ block: 'center' })
  }, [paraEmails])
  const { dados: calendario } = useBusca<Calendario>('/calendario')
  const { dados: bloqueados } = useBusca<unknown[]>('/bloqueios')
  const [janela, setJanela] = useState<'calendario' | 'senha' | 'dados' | 'bloqueados' | 'feedback' | 'sair' | 'excluir'>()
  const [credential, setCredential] = useState<string>()
  const fecha = () => {
    setJanela(undefined)
    setCredential(undefined)
  }
  if (!usuario) return null
  const nomeSenha = usuario.senhaPropria ? t.config.trocarSenha : t.config.criarSenha

  return (
    <>
      <Titulo texto={t.painel.configuracoes} />
      <Secao titulo={t.config.conta}>
        <div className="flex flex-wrap items-center gap-4 rounded-xl bg-aba p-5 lg:col-span-2">
          <Foto foto={usuario.foto} className="size-14" />
          <div className="min-w-36 flex-1">
            <b className="block text-xl leading-tight break-words">{usuario.nome}</b>
            <span className="text-[15px] break-all text-suave">{usuario.email}</span>
          </div>
          <button className={`${estiloPequeno} bg-fundo`} onClick={() => setJanela('sair')}><LogOut size={17} /> {t.painel.sair}</button>
        </div>
      </Secao>
      <Secao titulo={t.config.aparencia}>
        <Cartao titulo={t.config.tema}><EscolhaTema className="bg-fundo" /></Cartao>
        <Cartao titulo={t.config.idioma}>
          <Escolha className="bg-fundo" rotulo={t.config.idioma} atual={idiomaEscolhido} opcoes={[['sistema', t.config.sistema, Globe], ['pt-BR', 'Português', Brasil, 'BR'], ['en', 'English', EstadosUnidos, 'EN']]} aoEscolher={escolheIdioma} />
        </Cartao>
      </Secao>
      <Secao titulo={t.config.comoAvisar}>
        <Lista>
          <div className="px-5 py-3">
            <p className="flex items-center gap-4 font-semibold"><Bell size={20} /> <span className="flex-1">{t.config.noApp}</span> <span className="font-normal text-suave">{t.config.sempre}</span></p>
            <p className="pl-9 text-[15px] text-wrap text-suave">{t.config.noAppTexto}</p>
          </div>
          <Notificacoes />
          <EscolheEmails />
        </Lista>
      </Secao>
      <Secao titulo={t.agenda.titulo}>
        <Lista>
          <Linha Icone={Google} nome={t.config.calendario} texto={t.config.tambemIphone} estado={calendario && (calendario.ativo ? t.config.ligado : t.config.desligado)} aoClicar={() => setJanela('calendario')} />
        </Lista>
      </Secao>
      <Secao titulo={t.config.seguranca}>
        <Lista>
          <Linha Icone={KeyRound} nome={nomeSenha} aoClicar={() => setJanela('senha')} />
        </Lista>
      </Secao>
      <Secao titulo={t.config.privacidade}>
        <Lista>
          <Linha Icone={Ban} nome={t.bloqueio.lista} estado={bloqueados?.length} aoClicar={() => setJanela('bloqueados')} />
          <Linha Icone={Download} nome={t.config.dados} aoClicar={() => setJanela('dados')} />
        </Lista>
      </Secao>
      <Secao titulo={t.sobre}>
        <Lista>
          <Linha Icone={Star} nome={t.feedback.titulo} texto={t.feedback.linha} aoClicar={() => setJanela('feedback')} />
          <Linha Icone={ScrollText} nome={t.termos.titulo} para="/termos" />
          <Linha Icone={FileText} nome={t.config.politica} para="/privacidade" />
          <Linha Icone={Mail} nome={t.config.falar} texto="contato@vicentebrenner.com" href="mailto:contato@vicentebrenner.com" />
        </Lista>
      </Secao>
      {usuario.admin && <Secao titulo={t.teste.titulo}><ModoTeste /></Secao>}
      <button className="min-h-11 text-[15px] font-semibold text-erro-tinta underline" onClick={() => setJanela('excluir')}>{t.config.excluir}</button>

      {janela === 'calendario' && <JanelaCalendario aoFechar={fecha} />}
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
      {janela === 'feedback' && <JanelaFeedback aoFechar={fecha} />}
      {janela === 'sair' && <Confirma titulo={t.painel.sairTitulo} texto={t.painel.sairTexto} botao={t.painel.sair} enviar={sai} aoFechar={fecha} />}
      {janela === 'excluir' && <ExcluirConta aoFechar={fecha} />}
      <Salvo vezes={salvos} />
    </>
  )
}
