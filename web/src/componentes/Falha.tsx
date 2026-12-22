import { usePreferencias } from '../preferencias/contexto'
import { estiloLeve } from './estilos'

export function Falha({ tentar }: { tentar: () => void }) {
  const { t } = usePreferencias()
  return (
    <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-erro p-4 pl-6 text-erro-tinta">
      {t.formulario.semConexao}
      <button className={`${estiloLeve} bg-erro-tinta text-erro`} onClick={tentar}>{t.painel.tentar}</button>
    </div>
  )
}
