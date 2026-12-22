import { LogOut, Pencil, Search, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, ErroApi, type Convite, type Integrante, type Modulo } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Erro } from '../componentes/Aviso'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloCampo, estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Campo, Formulario, Marca } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Titulo } from '../componentes/Titulo'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

const Inicial = ({ nome }: { nome: string }) => (
  <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-destaque text-lg font-[850] text-destaque-tinta uppercase">{nome[0]}</span>
)

export function Membros() {
  const { t } = usePreferencias()
  const { banda, pode } = useBanda()
  const { atualiza } = useSessao()
  const vai = useNavigate()
  const id = banda?.banda.id
  const { dados, falhou, recarrega } = useBusca<Integrante[]>(id ? `/bandas/${id}/membros` : null)
  const { dados: convites } = useBusca<Convite[]>(id && pode('membros') ? `/convites/enviados/${id}` : null)
  const [editando, setEditando] = useState<Integrante>()
  const [removendo, setRemovendo] = useState<Integrante>()
  const [convidando, setConvidando] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const [cancelando, setCancelando] = useState<Convite>()

  return (
    <>
      <Titulo texto={t.membros.titulo} descricao={t.membros.sobre}>
        {banda?.gestor && <button className={estiloBotao} onClick={() => setConvidando(true)}><UserPlus size={20} /> {t.membros.convidar}</button>}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando />}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {dados?.map((m) => (
          <li key={m.id} className="surge flex items-center gap-4 rounded-[28px] bg-aba p-5">
            <Inicial nome={m.nome} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl !leading-tight">{m.nome}{m.eu && <span className="text-suave"> ({t.membros.voce})</span>}</h2>
              <p className="truncate text-suave">{m.funcao || t.membros.semFuncao}</p>
              {m.gestor ? (
                <span className="mt-1.5 inline-block rounded-full bg-botao px-3 py-0.5 text-[15px] font-bold text-botao-tinta">{t.conta.tipos.GESTOR[0]}</span>
              ) : (
                m.permissoes && <p className="mt-1 text-[15px] text-wrap">{t.membros.acesso}: {liberados(m, t.membros.modulos).join(', ') || t.membros.soAgenda}</p>
              )}
            </div>
            {banda?.gestor && (
              <div className="flex">
                <BotaoIcone nome={t.agenda.editar} alvo={m.nome} Icone={Pencil} aoClicar={() => setEditando(m)} />
                {!m.gestor && <BotaoIcone nome={t.membros.remover} alvo={m.nome} Icone={Trash2} aoClicar={() => setRemovendo(m)} />}
              </div>
            )}
          </li>
        ))}
        {convites?.filter((c) => c.status === 'PENDENTE').map((c) => (
          <li key={`c${c.id}`} className="surge flex items-center gap-4 rounded-[28px] border-2 border-dashed border-suave/40 p-5">
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl !leading-tight">{c.usuarioConvidado.nome}</h2>
              <p className="text-suave">{t.membros.esperando}</p>
            </div>
            {banda?.gestor && <button className={`${estiloLeve} bg-aba`} onClick={() => setCancelando(c)}>{t.config.cancelar}</button>}
          </li>
        ))}
      </ul>
      {banda && (
        <button className={`${estiloLeve} mt-8 bg-aba`} onClick={() => setSaindo(true)}>
          <LogOut size={18} /> {t.membros.sair}
        </button>
      )}
      {editando && <Editar membro={editando} aoFechar={() => setEditando(undefined)} />}
      {convidando && id && <Convidar bandaId={id} aoFechar={() => setConvidando(false)} />}
      {removendo && (
        <Excluir nome={t.membros.remover} texto={`${removendo.nome} ${t.membros.removerTexto}`} botao={t.membros.remover} caminho={`/bandas/membros/${removendo.id}`} aoFechar={() => setRemovendo(undefined)} />
      )}
      {cancelando && (
        <Excluir
          nome={t.membros.cancelar}
          texto={`${cancelando.usuarioConvidado.nome} ${t.membros.cancelarTexto}`}
          botao={t.membros.cancelarBotao}
          caminho={`/convites/${cancelando.id}`}
          aoFechar={() => setCancelando(undefined)}
        />
      )}
      {saindo && (
        <Excluir
          nome={t.membros.sair}
          texto={`${banda!.banda.nome}: ${t.membros.sairTexto}`}
          botao={t.membros.sair}
          caminho={`/bandas/${id}/saida`}
          aoFechar={() => setSaindo(false)}
          depois={() => {
            void atualiza()
            void vai('/painel')
          }}
        />
      )}
    </>
  )
}

const liberados = (m: Integrante, nomes: Record<Modulo, string>) => (Object.keys(nomes) as Modulo[]).filter((modulo) => m.permissoes?.[modulo]).map((modulo) => nomes[modulo])

function Editar({ membro, aoFechar }: { membro: Integrante; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const [gestor, setGestor] = useState(membro.gestor)
  const modulos = Object.entries(t.membros.modulos) as [Modulo, string][]
  return (
    <Janela titulo={membro.nome} aoFechar={aoFechar}>
      <Formulario
        botao={t.agenda.salvar}
        enviar={async (dados) => {
          const permissoes = Object.fromEntries(modulos.map(([modulo]) => [modulo, gestor ? membro.permissoes![modulo] : modulo in dados]))
          await api('PUT', `/bandas/membros/${membro.id}`, { funcao: dados.funcao, gestor, permissoes })
          void memoria.invalidateQueries()
          if (membro.eu) void atualiza()
          aoFechar()
        }}
      >
        <Campo rotulo={t.membros.funcao} dica={t.membros.dicaFuncao} name="funcao" required={false} maxLength={100} defaultValue={membro.funcao ?? ''} />
        <div>
          <Marca rotulo={t.membros.ehGestor} checked={gestor} onChange={(e) => setGestor(e.target.checked)} />
          <p className="ml-8 text-[15px] text-wrap text-suave">{t.membros.gestorTexto}</p>
        </div>
        {!gestor && (
          <fieldset>
            <legend className="mb-1 font-semibold">{t.membros.podeMexer}</legend>
            {modulos.map(([modulo, nome]) => <Marca key={modulo} rotulo={nome} name={modulo} defaultChecked={membro.permissoes?.[modulo]} />)}
          </fieldset>
        )}
      </Formulario>
    </Janela>
  )
}

function Convidar({ bandaId, aoFechar }: { bandaId: number; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const [termo, setTermo] = useState('')
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')
  const [enviados, setEnviados] = useState<number[]>([])
  const { dados } = useBusca<{ id: number; nome: string; username: string | null }[]>(busca ? `/usuarios/buscar?nome=${encodeURIComponent(busca)}` : null)

  const convida = async (usuarioConvidadoId: number) => {
    setErro('')
    try {
      await api('POST', '/convites', { bandaId, usuarioConvidadoId })
      setEnviados([...enviados, usuarioConvidadoId])
      void memoria.invalidateQueries()
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    }
  }

  return (
    <Janela titulo={t.membros.convidar} aoFechar={aoFechar}>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setBusca(termo.trim())
        }}
      >
        <input type="search" aria-label={t.membros.quem} placeholder={t.membros.quem} className={`${estiloCampo} min-w-0`} value={termo} onChange={(e) => setTermo(e.target.value)} />
        <button className="grid size-13 shrink-0 place-items-center rounded-2xl bg-botao text-botao-tinta" aria-label={t.membros.buscar}><Search size={20} /></button>
      </form>
      <p className="mt-2 mb-4 text-[15px] text-wrap text-suave">{t.membros.precisaConta}</p>
      <Erro texto={erro} />
      <ul className="grid grid-cols-1 gap-1">
        {dados?.map(({ id, nome, username }) => (
          <li key={id} className="flex min-h-14 items-center gap-3">
            <Inicial nome={nome} />
            <span className="min-w-0 flex-1 truncate"><b>{nome}</b>{username && <span className="text-suave"> @{username}</span>}</span>
            {enviados.includes(id) ? (
              <span className="font-semibold text-suave">{t.membros.convidado}</span>
            ) : (
              <button className={`${estiloLeve} bg-aba`} onClick={() => convida(id)}>{t.membros.chamar}</button>
            )}
          </li>
        ))}
      </ul>
      {dados?.length === 0 && <p className="text-suave">{t.membros.ninguem}</p>}
    </Janela>
  )
}
