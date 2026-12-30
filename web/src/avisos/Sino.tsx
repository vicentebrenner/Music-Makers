import { Bell } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Aviso } from '../api/cliente'
import { Suspenso } from '../componentes/Suspenso'
import { usePreferencias } from '../preferencias/contexto'
import { Avisos } from './Avisos'
import { recarregaAvisos } from './useAvisos'

type Props = { dados?: { naoLidos: number; avisos: Aviso[] }; escolheBanda: (id: number) => void; abreConvite: (bandaId: number) => void }

export function Sino({ dados, ...acoes }: Props) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)
  const naoLidos = dados?.naoLidos ?? 0
  // A lista só recarrega ao fechar: enquanto está aberta, dá para ver o que é novo
  const fecha = () => {
    setAberto(false)
    void recarregaAvisos()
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
        onClick={() => setAberto(true)}
      >
        <Bell key={naoLidos} size={20} className={naoLidos ? 'toca' : ''} />
        {naoLidos > 0 && (
          <span className="absolute -top-0.5 -right-0.5 grid h-6 min-w-6 place-items-center rounded-full bg-destaque px-1.5 text-[13px] font-extrabold text-destaque-tinta">{naoLidos}</span>
        )}
      </button>
      {aberto && <Suspenso ancora={botao} rotulo={t.avisos.titulo} altura={640} semTitulo aoFechar={fecha}><Avisos avisos={dados?.avisos ?? []} {...acoes} /></Suspenso>}
    </>
  )
}
