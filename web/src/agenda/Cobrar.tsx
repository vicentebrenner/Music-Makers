import { BellRing, Check } from 'lucide-react'
import { useState } from 'react'
import { api, tenta, type Evento } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { estiloLeve } from '../componentes/estilos'
import { usePreferencias } from '../preferencias/contexto'

// Avisa quem ainda não disse se vai, uma vez por dia. A própria pessoa não conta
export function Cobrar({ evento }: { evento: Evento }) {
  const { t } = usePreferencias()
  const [enviando, setEnviando] = useState(false)
  const faltam = (evento.pessoas?.filter((p) => !p.resposta).length ?? 0) - (evento.minhaResposta ? 0 : 1)
  if (faltam < 1) return null
  const cobra = async () => {
    setEnviando(true)
    await tenta(api('POST', `/eventos/${evento.id}/cobranca`))
    await memoria.invalidateQueries()
    setEnviando(false)
  }
  return (
    <button className={`${estiloLeve} mt-4 bg-fundo`} disabled={enviando || evento.cobradoHoje} onClick={() => void cobra()}>
      {evento.cobradoHoje ? <><Check size={18} /> {t.agenda.cobrado}</> : <><BellRing size={18} /> {t.agenda.cobrar}</>}
    </button>
  )
}
