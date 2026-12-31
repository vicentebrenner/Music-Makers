import { useState } from 'react'
import { api, ErroApi, type Evento, type Resposta } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { useOnline } from '../componentes/useOnline'
import { usePreferencias } from '../preferencias/contexto'

const respostas: Resposta[] = ['VOU', 'TALVEZ', 'NAO_VOU']

export function Presenca({ evento, className }: { evento: Pick<Evento, 'id' | 'minhaResposta'>; className: string }) {
  const { t } = usePreferencias()
  const online = useOnline()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState<Resposta>()
  const marcada = enviando ?? evento.minhaResposta

  const responde = async (resposta: Resposta) => {
    setErro('')
    setEnviando(resposta)
    try {
      await api('PUT', `/eventos/${evento.id}/presenca`, { resposta })
      await memoria.invalidateQueries()
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    } finally {
      setEnviando(undefined)
    }
  }

  return (
    <>
      <div role="group" aria-label={t.agenda.responda} className={`flex rounded-lg p-1 ${className}`}>
        {respostas.map((r) => (
          <button
            key={r}
            aria-pressed={marcada === r}
            disabled={!online}
            className="min-h-11 flex-1 rounded-lg px-3 font-bold whitespace-nowrap transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta disabled:opacity-60"
            onClick={() => responde(r)}
          >
            {t.agenda.respostas[r]}
          </button>
        ))}
      </div>
      {!online && <p className="mt-2 text-[15px] text-wrap">{t.agenda.semRede}</p>}
      <Erro texto={erro} />
    </>
  )
}
