import { useState, type ComponentProps, type ReactNode } from 'react'
import { api, ErroApi, type Calendario, type Painel, type PerfilMusico } from '../api/cliente'
import { Campo, Formulario } from '../componentes/Formulario'
import { estiloBotao } from '../componentes/estilos'
import { memoria, useBusca } from '../api/useBusca'
import { useSessao } from '../conta/contexto'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { FormularioMusico } from '../perfil/FormularioMusico'
import { usePreferencias } from '../preferencias/contexto'

const Secao = ({ titulo, texto, children }: { titulo: string; texto?: string; children: ReactNode }) => (
  <section className="grid gap-x-10 gap-y-5 border-t-2 border-aba py-8 lg:grid-cols-[260px_1fr]">
    <div>
      <h2 className="text-2xl">{titulo}</h2>
      {texto && <p className="mt-2 text-[15px] text-suave">{texto}</p>}
    </div>
    <div className="max-w-md">{children}</div>
  </section>
)

type EscolhaProps<T extends string> = { rotulo: string; atual: T; opcoes: [T, string][]; aoEscolher: (valor: T) => void }

function Escolha<T extends string>({ rotulo, atual, opcoes, aoEscolher }: EscolhaProps<T>) {
  return (
    <div role="group" aria-label={rotulo} className="flex rounded-full bg-aba p-1.5">
      {opcoes.map(([valor, nome]) => (
        <button
          key={valor}
          aria-pressed={atual === valor}
          className="min-h-12 flex-1 rounded-full px-4 font-bold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
          onClick={() => aoEscolher(valor)}
        >
          {nome}
        </button>
      ))}
    </div>
  )
}

function Musico({ id, aoSalvar }: { id: number; aoSalvar: () => void }) {
  const { t } = usePreferencias()
  const { dados } = useBusca<PerfilMusico>(`/musicos/usuario/${id}`)
  return dados && <FormularioMusico perfil={dados} botao={t.config.salvar} aoSalvar={aoSalvar} />
}

function LinkCalendario() {
  const { t } = usePreferencias()
  const { dados, recarrega } = useBusca<Calendario>('/calendario')
  const [endereco, setEndereco] = useState('')
  const [copiado, setCopiado] = useState(false)
  if (!dados) return null

  const cria = async () => {
    const novo = await api<Calendario>('POST', '/calendario')
    setEndereco(novo.endereco ?? '')
    setCopiado(false)
    await recarrega()
  }
  const desliga = async () => {
    await api('DELETE', '/calendario').catch(() => {})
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
        <Formulario botao={dados.ativo ? t.config.trocarEndereco : t.config.criarEndereco} enviar={cria}>
          {dados.ativo && <p className="text-wrap text-suave">{t.config.calendarioAtivo}</p>}
        </Formulario>
      )}
      {dados.ativo && <button className="mt-3 block min-h-11 font-semibold text-suave underline" onClick={desliga}>{t.config.desligar}</button>}
    </>
  )
}

type ExcluirProps = { rotulo: string; texto: string; enviar: ComponentProps<typeof Formulario>['enviar']; children: ReactNode }

function Excluir({ rotulo, texto, enviar, children }: ExcluirProps) {
  const { t } = usePreferencias()
  const [aberto, setAberto] = useState(false)
  if (!aberto) {
    return <button className="mt-3 min-h-11 font-semibold text-suave underline" onClick={() => setAberto(true)}>{rotulo}</button>
  }
  return (
    <div className="mt-5 w-full rounded-[28px] bg-aba p-5">
      <p className="mb-4">{texto}</p>
      <Formulario botao={t.config.excluirDeVez} enviar={enviar}>{children}</Formulario>
      <button className="mt-3 min-h-11 font-semibold underline" onClick={() => setAberto(false)}>{t.config.cancelar}</button>
    </div>
  )
}

export function Configuracoes() {
  const { t, tema, idioma, escolheTema, escolheIdioma } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const { dados } = useBusca<Painel>('/painel')
  const [aviso, setAviso] = useState('')
  if (!usuario) return null
  const banda = usuario.gestor && dados?.banda

  const avisa = () => {
    void memoria.invalidateQueries()
    setAviso(t.config.salvo)
    setTimeout(() => setAviso(''), 3000)
  }
  const rotaPerfil = usuario.tipoUsuario === 'GESTOR' ? 'gestores' : 'musicos'

  return (
    <>
      <title>{`${t.painel.configuracoes} | Music Makers`}</title>
      <h1 className="mb-8 text-[clamp(2.5rem,6vw,4.5rem)]">{t.painel.configuracoes}</h1>

      <Secao titulo={t.config.tema}>
        <Escolha rotulo={t.config.tema} atual={tema} opcoes={[['claro', t.config.claro], ['escuro', t.config.escuro]]} aoEscolher={escolheTema} />
      </Secao>
      <Secao titulo={t.config.idioma} texto={t.config.idiomaTexto}>
        <Escolha rotulo={t.config.idioma} atual={idioma} opcoes={[['pt-BR', 'Português'], ['en', 'English']]} aoEscolher={escolheIdioma} />
      </Secao>

      {banda && (
        <Secao titulo={t.config.banda}>
          <FormularioBanda banda={banda} botao={t.config.salvar} aoSalvar={avisa} />
          <Excluir
            rotulo={t.config.excluirBanda}
            texto={t.config.excluirBandaTexto}
            enviar={async ({ confirmacao }) => {
              if (confirmacao.trim() !== banda.nome) throw new ErroApi(0, t.config.nomeDiferente)
              await api('DELETE', `/bandas/${banda.id}`)
              memoria.clear()
              await atualiza()
            }}
          >
            <Campo rotulo={t.config.digiteNome} name="confirmacao" autoComplete="off" className="bg-fundo" />
          </Excluir>
        </Secao>
      )}
      <Secao titulo={t.config.calendario} texto={t.config.calendarioTexto}>
        <LinkCalendario />
      </Secao>
      {usuario.tipoUsuario === 'MUSICO' && (
        <Secao titulo={t.config.perfil} texto={t.config.perfilTexto}>
          <Musico id={usuario.id} aoSalvar={avisa} />
        </Secao>
      )}

      <Secao titulo={t.config.conta} texto={usuario.email}>
        <Formulario
          botao={t.config.salvar}
          enviar={async ({ nome }) => {
            await api('POST', `/${rotaPerfil}/usuario/${usuario.id}/completo`, { nome })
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
            avisa()
          }}
        >
          <Campo rotulo={t.config.senhaAtual} name="senhaAtual" type="password" autoComplete="current-password" />
          <Campo rotulo={t.conta.novaSenha} dica={t.conta.dicaSenha} name="novaSenha" type="password" autoComplete="new-password" minLength={8} maxLength={72} />
        </Formulario>
      </Secao>

      <Secao titulo={t.config.sair}>
        <div className="grid justify-items-start gap-2">
          <button className={estiloBotao} onClick={sai}>{t.painel.sair}</button>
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

      <p
        role="status"
        className={`fixed bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-full bg-tinta px-6 py-3 font-bold text-fundo transition-[opacity,translate] duration-300 md:bottom-8 ${aviso ? '' : 'pointer-events-none translate-y-6 opacity-0'}`}
      >
        {aviso}
      </p>
    </>
  )
}
