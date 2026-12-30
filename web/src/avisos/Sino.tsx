import { Bell } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Aviso } from '../api/cliente'
import { Suspenso } from '../componentes/Suspenso'
import { useSessao } from '../conta/contexto'
import { OferecaNotificacoes } from '../painel/Notificacoes'
import { suporta } from '../painel/push'
import { usePreferencias } from '../preferencias/contexto'
import { Avisos } from './Avisos'
import { recarregaAvisos } from './useAvisos'

type Props = { dados?: { naoLidos: number; avisos: Aviso[] }; escolheBanda: (id: number) => void; abreConvite: (bandaId: number) => void }

export function Sino({ dados, ...acoes }: Props) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  const naoLidos = dados?.naoLidos ?? 0
  const [oferece, setOferece] = useState(false)
  // A lista só recarrega ao fechar: enquanto está aberta, dá para ver o que é novo
  const fecha = () => {
    setAberto(false)
    void recarregaAvisos()
  }
  // Na primeira vez, oferece avisar também com o app fechado. Só quem ainda não respondeu ao navegador
  const abre = () => {
    setAberto(true)
    if (!suporta() || Notification.permission !== 'default' || localStorage.getItem('ofereceu') || usuario?.demonstracao) return
    localStorage.setItem('ofereceu', '1')
    setOferece(true)
  }
  return (
    <>
      <button
        ref={botao}
        className="relative grid size-12 shrink-0 place-items-center rounded-full bg-aba"
        title={t.avisos.titulo}
        aria-label={naoLidos ? `${t.avisos.titulo}: ${naoLidos} ${t.avisos.novos}` : t.avisos.titulo}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        onClick={abre}
      >
        <Bell key={naoLidos} size={20} className={naoLidos ? 'toca' : ''} />
        {naoLidos > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid h-6 min-w-6 place-items-center rounded-full bg-destaque px-1.5 text-[13px] font-extrabold text-destaque-tinta">{naoLidos}</span>
        )}
      </button>
      {aberto && <Suspenso ancora={botao} rotulo={t.avisos.titulo} altura={640} semTitulo aoFechar={fecha}><Avisos avisos={dados?.avisos ?? []} {...acoes} /></Suspenso>}
      {oferece && <OferecaNotificacoes aoFechar={() => setOferece(false)} />}
    </>
  )
}
