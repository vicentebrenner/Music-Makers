import { ArrowLeft, Link2, Search } from 'lucide-react'
import { useState } from 'react'
import { api, ErroApi, type Banda } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { estiloCampo, estiloLeve } from '../componentes/estilos'
import { Foto } from '../componentes/Foto'
import { Janela } from '../componentes/Janela'
import { Opcao } from '../componentes/Opcao'
import { usePreferencias } from '../preferencias/contexto'
import { LinkConvite } from './LinkConvite'

export function Convidar({ banda, aoFechar }: { banda: Banda; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const [jeito, setJeito] = useState<'link' | 'nome'>()
  return (
    <Janela titulo={jeito === 'link' ? t.convite.link : jeito === 'nome' ? t.convite.nome : t.convite.como} aoFechar={aoFechar}>
      {jeito && <button className={`${estiloLeve} mb-4 -ml-3 !px-3`} onClick={() => setJeito(undefined)}><ArrowLeft size={18} /> {t.convite.outroJeito}</button>}
      {!jeito && (
        <div className="grid gap-3">
          <Opcao Icone={Link2} nome={t.convite.link} texto={t.convite.linkTexto} aoClicar={() => setJeito('link')} />
          <Opcao Icone={Search} nome={t.convite.nome} texto={t.convite.nomeTexto} aoClicar={() => setJeito('nome')} />
        </div>
      )}
      {jeito === 'link' && <LinkConvite bandaId={banda.id} nome={banda.nome} />}
      {jeito === 'nome' && <PeloNome bandaId={banda.id} />}
      <p className="mt-5 text-[15px] text-wrap text-suave">{t.convite.oQueVe}</p>
    </Janela>
  )
}

function PeloNome({ bandaId }: { bandaId: number }) {
  const { t } = usePreferencias()
  const [termo, setTermo] = useState('')
  const [busca, setBusca] = useState('')
  const [erro, setErro] = useState('')
  const [enviados, setEnviados] = useState<number[]>([])
  const { dados } = useBusca<{ id: number; nome: string; username: string | null; foto: string | null }[]>(busca ? `/usuarios/buscar?nome=${encodeURIComponent(busca)}` : null)

  const convida = async (usuarioConvidadoId: number) => {
    setErro('')
    try {
      await api('POST', '/convites', { bandaId, usuarioConvidadoId, busca })
      setEnviados([...enviados, usuarioConvidadoId])
      void memoria.invalidateQueries()
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    }
  }

  return (
    <>
      <form
        className="mb-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const novo = termo.trim()
          setErro(novo.length < 3 ? t.membros.tresLetras : '')
          setBusca(novo.length < 3 ? '' : novo)
        }}
      >
        <input type="search" autoFocus aria-label={t.membros.quem} placeholder={t.membros.quem} className={`${estiloCampo} min-w-0`} value={termo} onChange={(e) => setTermo(e.target.value)} />
        <button className="grid size-13 shrink-0 place-items-center rounded-lg bg-botao text-botao-tinta" aria-label={t.membros.buscar}><Search size={20} /></button>
      </form>
      <Erro texto={erro} />
      <ul className="grid grid-cols-1 gap-1">
        {dados?.map(({ id, nome, username, foto }) => (
          <li key={id} className="flex min-h-14 items-center gap-3">
            <Foto foto={foto} />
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
    </>
  )
}
