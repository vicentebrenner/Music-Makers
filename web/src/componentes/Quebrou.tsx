import { usePreferencias } from '../preferencias/contexto'
import { estiloBotao } from './estilos'
import { Quebrado } from './Quebrado'

export function Quebrou() {
  const { t } = usePreferencias()
  const titulo = navigator.onLine ? t.quebrou.titulo : t.quebrou.semInternet
  return (
    <main role="alert" className="grid min-h-svh place-content-center justify-items-center gap-6 overflow-x-clip p-6 text-center">
      <title>{`${titulo} | Music Makers`}</title>
      <Quebrado />
      <h1 className="max-w-[12ch] text-titulo">{titulo}</h1>
      <p className="text-apoio text-suave">{navigator.onLine ? t.quebrou.texto : t.quebrou.conecte}</p>
      <button className={estiloBotao} onClick={() => location.reload()}>{t.painel.tentar}</button>
    </main>
  )
}
