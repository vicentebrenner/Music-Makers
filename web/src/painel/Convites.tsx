import { api, type Convite } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { estiloBotao } from '../componentes/estilos'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

export function Convites() {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const { dados } = useBusca<Convite[]>('/convites/pendentes')
  const responde = async (id: number, resposta: 'aceitar' | 'recusar') => {
    await api('PUT', `/convites/${id}/${resposta}`).catch(() => {})
    await Promise.all([memoria.invalidateQueries(), atualiza()])
  }
  return dados?.map(({ id, banda, usuarioGestor }) => (
    <section key={id} className="surge mb-3 flex flex-wrap items-center gap-4 rounded-[32px] bg-destaque p-6 text-destaque-tinta">
      <div className="min-w-52 flex-1">
        <h2 className="text-2xl">{banda.nome}</h2>
        <p className="mt-1">{usuarioGestor.nome} {t.painel.convidou}</p>
      </div>
      <button className="min-h-12 px-3 font-bold underline" onClick={() => responde(id, 'recusar')}>{t.painel.recusar}</button>
      <button className={`${estiloBotao} dark:bg-white dark:text-destaque`} onClick={() => responde(id, 'aceitar')}>{t.painel.aceitar}</button>
    </section>
  ))
}
