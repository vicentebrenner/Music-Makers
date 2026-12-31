import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, ErroApi, type Aviso, type Convite, type Resposta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { useOnline } from '../componentes/useOnline'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

type Props = { aviso: Aviso; depois: () => void; escolheBanda: (id: number) => void }

const respostas: Resposta[] = ['VOU', 'TALVEZ', 'NAO_VOU']

// Convite e compromisso novo se respondem ali mesmo
export function Responde({ aviso, depois, escolheBanda }: Props) {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const vai = useNavigate()
  const convida = aviso.tipo === 'CONVITE' || aviso.tipo === 'CANDIDATURA_APROVADA'
  const { dados } = useBusca<Convite[]>(convida ? '/convites/pendentes' : null)
  const [erro, setErro] = useState('')
  const online = useOnline()
  const [ocupado, setOcupado] = useState(false)
  const convite = dados?.find((c) => c.banda.id === aviso.bandaId)
  if (convida ? !convite : aviso.tipo !== 'EVENTO_NOVO' && aviso.tipo !== 'EVENTO_COBRADO') return null

  const envia = async (caminho: string, corpo?: object) => {
    setErro('')
    setOcupado(true)
    try {
      await api('PUT', caminho, corpo)
      await memoria.invalidateQueries({ predicate: (q) => q.queryKey[0] !== '/avisos' })
      if (convida) await atualiza()
      depois()
      return true
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
      setOcupado(false)
    }
  }
  const aceita = async () => {
    if (!(await envia(`/convites/${convite!.id}/aceitar`))) return
    escolheBanda(aviso.bandaId!)
    void vai('/painel')
  }
  const botoes: [string, () => Promise<unknown>][] = convida
    ? [[t.painel.aceitar, aceita], [t.painel.recusar, () => envia(`/convites/${convite!.id}/recusar`)]]
    : respostas.map((resposta) => [t.agenda.respostas[resposta], () => envia(`/eventos/${aviso.alvoId}/presenca`, { resposta })])

  return (
    <div className="px-3 pb-3">
      <div className="flex flex-wrap gap-1.5 pl-14">
        {botoes.map(([nome, faz], i) => (
          <button key={nome} disabled={ocupado || !online} className={`min-h-11 rounded-lg px-4 text-[15px] font-bold transition-opacity hover:opacity-75 disabled:opacity-60 ${!convida ? (aviso.tipo === 'EVENTO_COBRADO' ? 'bg-fundo text-tinta' : 'bg-aba') : i === 0 ? 'bg-botao text-botao-tinta' : 'bg-fundo text-tinta'}`} onClick={() => void faz()}>{nome}</button>
        ))}
      </div>
      {!online && <p className="mt-1 pl-14 text-[15px] text-wrap">{t.agenda.semRede}</p>}
      <Erro texto={erro} />
    </div>
  )
}
