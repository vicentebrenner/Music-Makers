import { useState } from 'react'
import { api, tenta, type Convite } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Confirma } from '../componentes/Confirma'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Bloquear } from '../publico/Bloquear'
import { estiloDiscreto } from '../publico/Denunciar'

export function Convites() {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const { dados } = useBusca<Convite[]>('/convites/pendentes')
  const [recusando, setRecusando] = useState<number>()
  const responde = async (id: number, resposta: 'aceitar' | 'recusar') => {
    try {
      await api('PUT', `/convites/${id}/${resposta}`)
    } finally {
      await Promise.all([memoria.invalidateQueries(), atualiza()])
    }
  }
  return (
    <>
      {dados?.map(({ id, banda, usuarioGestor }) => (
        <section key={id} className="surge mb-3 flex flex-wrap items-center gap-4 rounded-[32px] bg-destaque p-6 text-destaque-tinta">
          <div className="min-w-52 flex-1">
            <h2 className="text-2xl">{banda.nome}</h2>
            <p className="mt-1">{usuarioGestor.nome} {t.painel.convidou}</p>
          </div>
          <button className={`${estiloLeve} min-h-12 bg-black/20`} onClick={() => setRecusando(id)}>{t.painel.recusar}</button>
          <button className={`${estiloBotao} !bg-white !text-destaque`} onClick={() => tenta(responde(id, 'aceitar'))}>{t.painel.aceitar}</button>
          <div className="-mt-2 -mb-3 basis-full"><Bloquear origem="CONVITE" alvo={id} nome={banda.nome} className={`${estiloDiscreto} !px-0 !text-destaque-tinta`} depois={() => void atualiza()} /></div>
        </section>
      ))}
      {recusando && (
        <Confirma perigo titulo={t.painel.recusarTitulo} texto={t.painel.recusarTexto} botao={t.painel.recusar} enviar={() => responde(recusando, 'recusar')} aoFechar={() => setRecusando(undefined)} />
      )}
    </>
  )
}
