import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, type Convite as ConviteDireto } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Confirma } from '../componentes/Confirma'
import { estiloLeve } from '../componentes/estilos'
import { Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Convite } from './Convite'
import { PeloLink, type ConviteAberto } from './PeloLink'

type Props = { escolheBanda: (id: number) => void; aoFechar: () => void }

// Convite que chegou no sininho
export function JanelaConvite({ bandaId, escolheBanda, aoFechar }: Props & { bandaId: number }) {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const vai = useNavigate()
  const { dados, falhou } = useBusca<ConviteDireto[]>('/convites/pendentes')
  const [recusando, setRecusando] = useState(false)
  const convite = dados?.find((c) => c.banda.id === bandaId)
  const responde = async (resposta: 'aceitar' | 'recusar') => {
    await api('PUT', `/convites/${convite!.id}/${resposta}`)
    await Promise.all([memoria.invalidateQueries(), atualiza()])
    aoFechar()
  }

  return (
    <Janela titulo={t.convite.titulo} aoFechar={aoFechar}>
      {!dados && !falhou && <Carregando quantos={1} className="" />}
      {falhou && <p>{t.formulario.semConexao}</p>}
      {dados && !convite && <p className="text-wrap">{t.convite.respondido}</p>}
      {convite && (
        <Convite banda={convite.banda} texto={`${convite.usuarioGestor.nome} ${t.convite.convidou}`}>
          <div className="grid w-full gap-2">
            <Formulario
              botao={t.painel.aceitar}
              enviar={async () => {
                await responde('aceitar')
                escolheBanda(bandaId)
                void vai('/painel')
              }}
            />
            <button className={`${estiloLeve} min-h-12 bg-aba`} onClick={() => setRecusando(true)}>{t.painel.recusar}</button>
          </div>
        </Convite>
      )}
      {recusando && <Confirma perigo titulo={t.painel.recusarTitulo} texto={t.painel.recusarTexto} botao={t.painel.recusar} enviar={() => responde('recusar')} aoFechar={() => setRecusando(false)} />}
    </Janela>
  )
}

// Convite por link, para quem abriu já com a conta aberta
export function JanelaLink({ token, escolheBanda, aoFechar }: Props & { token: string }) {
  const { t } = usePreferencias()
  const { dados, falhou, sumiu } = useBusca<ConviteAberto>(`/publico/convites/${encodeURIComponent(token)}`)
  return (
    <Janela titulo={t.convite.titulo} aoFechar={aoFechar}>
      {!dados && !falhou && <Carregando quantos={1} className="" />}
      {falhou && <p className="text-wrap">{sumiu ? t.convite.vencido : t.formulario.semConexao}</p>}
      {dados && (
        <PeloLink
          token={token}
          convite={dados}
          aoEntrar={(id) => {
            escolheBanda(id)
            aoFechar()
          }}
        />
      )}
    </Janela>
  )
}
