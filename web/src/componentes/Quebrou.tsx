import { usePreferencias } from '../preferencias/contexto'
import { Desmontada } from './Desmontada'
import { estiloBotao } from './estilos'

export function Quebrou() {
  const { t } = usePreferencias()
  return (
    <main role="alert" className="grid min-h-svh place-content-center justify-items-center gap-6 overflow-x-clip p-6 text-center">
      <title>{`${t.quebrou.titulo} | Music Makers`}</title>
      <Desmontada />
      <h1 className="max-w-[12ch] text-titulo">{t.quebrou.titulo}</h1>
      <p className="text-apoio text-suave">{t.quebrou.texto}</p>
      <button className={estiloBotao} onClick={() => location.reload()}>{t.painel.tentar}</button>
    </main>
  )
}
