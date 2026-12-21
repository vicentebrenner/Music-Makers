import { usePreferencias } from '../preferencias/contexto'

export function Falha({ tentar }: { tentar: () => void }) {
  const { t } = usePreferencias()
  return (
    <p role="alert" className="mb-3 rounded-2xl bg-erro px-4 py-3 text-erro-tinta">
      {t.formulario.semConexao} <button className="font-bold underline" onClick={tentar}>{t.painel.tentar}</button>
    </p>
  )
}
