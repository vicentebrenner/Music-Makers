import { useState, type ComponentProps, type ReactNode } from 'react'
import { Link } from 'react-router'
import { api, ErroApi, type Calendario } from '../api/cliente'
import { useBanda } from '../banda/contexto'
import { Confirma } from '../componentes/Confirma'
import { Escolha } from '../componentes/Escolha'
import { Campo, Formulario } from '../componentes/Formulario'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { memoria, useBusca } from '../api/useBusca'
import { useSessao } from '../conta/contexto'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { FormularioPagina } from '../perfil/FormularioPagina'
import { usePreferencias } from '../preferencias/contexto'
import { Notificacoes } from './Notificacoes'
import { religaNotificacoes } from './push'

const Secao = ({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) => (
  <section className="grid gap-x-10 gap-y-5 border-t-2 border-aba py-8 lg:grid-cols-[260px_1fr]">
    <div>
      <h2 className="text-2xl">{titulo}</h2>
      {texto && <p className="mt-2 text-[15px] text-suave">{texto}</p>}
    </div>
    <div className="max-w-md">{children}</div>
  </section>
)

function LinkCalendario() {
  const { t } = usePreferencias()
  const { dados, recarrega } = useBusca<Calendario>('/calendario')
  const [endereco, setEndereco] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [pergunta, setPergunta] = useState<'trocar' | 'desligar'>()
  if (!dados) return null

  const cria = async () => {
    const novo = await api<Calendario>('POST', '/calendario')
    setEndereco(novo.endereco ?? '')
    setCopiado(false)
    await recarrega()
  }
  const desliga = async () => {
    await api('DELETE', '/calendario')
    setEndereco('')
    await recarrega()
  }
  const copia = () => navigator.clipboard.writeText(endereco).then(() => setCopiado(true), () => {})

  return (
    <>
      {endereco ? (
        <>
          <Campo rotulo={t.config.enderecoCalendario} dica={t.config.comoUsar} value={endereco} readOnly onFocus={(e) => e.target.select()} />
          <button className={`${estiloBotao} mt-4`} onClick={copia}>{copiado ? t.config.copiado : t.config.copiar}</button>
        </>
      ) : (
        <Formulario botao={dados.ativo ? t.config.trocarEndereco : t.config.criarEndereco} enviar={async () => (dados.ativo ? setPergunta('trocar') : cria())}>
          {dados.ativo && <p className="text-wrap text-suave">{t.config.calendarioAtivo}</p>}
        </Formulario>
      )}
      {dados.ativo && <button className={`${estiloLeve} mt-3 bg-aba`} onClick={() => setPergunta('desligar')}>{t.config.desligar}</button>}
      {pergunta && (
        <Confirma
          perigo={pergunta === 'desligar'}
          titulo={pergunta === 'desligar' ? t.config.desligarTitulo : t.config.trocarTitulo}
          texto={pergunta === 'desligar' ? t.config.desligarTexto : t.config.trocarTexto}
          botao={pergunta === 'desligar' ? t.config.desligar : t.config.trocarEndereco}
          enviar={pergunta === 'desligar' ? desliga : cria}
          aoFechar={() => setPergunta(undefined)}
        />
      )}
    </>
  )
}

type ExcluirProps = { rotulo: string; texto: string; enviar: ComponentProps<typeof Formulario>['enviar']; children: ReactNode }

function Excluir({ rotulo, texto, enviar, children }: ExcluirProps) {
  const { t } = usePreferencias()
  const [aberto, setAberto] = useState(false)
  if (!aberto) {
    return <button className={`${estiloLeve} mt-3 bg-erro text-erro-tinta`} onClick={() => setAberto(true)}>{rotulo}</button>
  }
  return (
    <div className="mt-5 w-full rounded-[28px] bg-aba p-5">
      <p className="mb-4">{texto}</p>
      <Formulario perigo botao={t.config.excluirDeVez} enviar={enviar}>{children}</Formulario>
      <button className={`${estiloLeve} mt-3 w-full bg-fundo`} onClick={() => setAberto(false)}>{t.config.cancelar}</button>
    </div>
  )
}

export function Configuracoes() {
  const { t, temaEscolhido, idiomaEscolhido, escolheTema, escolheIdioma } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const { banda: atual } = useBanda()
  const [salvos, setSalvos] = useState(0)
  const [saindo, setSaindo] = useState(false)
  if (!usuario) return null
  const banda = atual?.gestor && atual.banda

  const avisa = () => {
    void memoria.invalidateQueries()
    setSalvos((n) => n + 1)
  }

  return (
    <>
      <Titulo texto={t.painel.configuracoes} descricao={t.config.sobre} />

      <Secao titulo={t.config.tema}>
        <Escolha rotulo={t.config.tema} atual={temaEscolhido} opcoes={[['sistema', t.config.sistema], ['claro', t.config.claro], ['escuro', t.config.escuro]]} aoEscolher={escolheTema} />
      </Secao>
      <Secao titulo={t.config.idioma} texto={t.config.idiomaTexto}>
        <Escolha rotulo={t.config.idioma} atual={idiomaEscolhido} opcoes={[['sistema', t.config.sistema], ['pt-BR', 'Português'], ['en', 'English']]} aoEscolher={escolheIdioma} />
      </Secao>

      {banda && (
        <Secao key={banda.id} titulo={t.config.banda} texto={banda.nome}>
          <FormularioBanda banda={banda} botao={t.config.salvar} aoSalvar={avisa} />
          <Excluir
            rotulo={t.config.excluirBanda}
            texto={t.config.excluirBandaTexto}
            enviar={async ({ confirmacao }) => {
              if (confirmacao.trim() !== banda.nome) throw new ErroApi(0, t.config.nomeDiferente)
              await api('DELETE', `/bandas/${banda.id}`)
              await atualiza()
              await memoria.invalidateQueries()
            }}
          >
            <Campo rotulo={t.config.digiteNome} name="confirmacao" autoComplete="off" className="bg-fundo" />
          </Excluir>
        </Secao>
      )}
      {banda && (
        <Secao key={`p${banda.id}`} titulo={t.pagina.titulo} texto={t.pagina.texto}>
          <FormularioPagina bandaId={banda.id} aoSalvar={avisa} />
        </Secao>
      )}
      <Secao titulo={t.config.calendario} texto={t.config.calendarioTexto}>
        <LinkCalendario />
      </Secao>
      <Secao titulo={t.config.conta} texto={usuario.email}>
        <Formulario
          botao={t.config.salvar}
          enviar={async ({ nome }) => {
            await api('PUT', '/conta/preferencias', { nome })
            await atualiza()
            avisa()
          }}
        >
          <Campo rotulo={t.conta.nome} name="nome" autoComplete="name" defaultValue={usuario.nome} maxLength={255} />
        </Formulario>
      </Secao>

      <Secao titulo={t.conta.senha} texto={t.config.senhaTexto}>
        <Formulario
          limpa
          botao={t.config.trocarSenha}
          enviar={async ({ senhaAtual, novaSenha }) => {
            await api('PUT', '/conta/senha', { senhaAtual, novaSenha })
            void religaNotificacoes()
            avisa()
          }}
        >
          <Campo rotulo={t.config.senhaAtual} name="senhaAtual" type="password" autoComplete="current-password" />
          <Campo rotulo={t.conta.novaSenha} dica={t.conta.dicaSenha} name="novaSenha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
        </Formulario>
      </Secao>

      <Secao titulo={t.config.notificacoes} texto={t.config.notificacoesTexto}>
        <Notificacoes />
      </Secao>

      <Secao titulo={t.config.dados} texto={t.config.dadosTexto}>
        <a className={estiloBotao} href="/api/conta/dados" download>{t.config.baixarDados}</a>
        <Link className="mt-3 block min-h-11 font-semibold text-suave underline" to="/privacidade">{t.privacidade.titulo}</Link>
      </Secao>

      <Secao titulo={t.config.sair}>
        <div className="grid justify-items-start gap-2">
          <button className={estiloBotao} onClick={() => setSaindo(true)}>{t.painel.sair}</button>
          <Excluir
            rotulo={t.config.excluir}
            texto={t.config.excluirTexto}
            enviar={async ({ senha }) => {
              await api('DELETE', `/usuarios/${usuario.id}`, { senha })
              await atualiza()
            }}
          >
            <Campo rotulo={t.conta.senha} name="senha" type="password" autoComplete="current-password" className="bg-fundo" />
          </Excluir>
        </div>
      </Secao>

      {saindo && <Confirma titulo={t.painel.sairTitulo} texto={t.painel.sairTexto} botao={t.painel.sair} enviar={sai} aoFechar={() => setSaindo(false)} />}
      <Salvo vezes={salvos} />
    </>
  )
}
