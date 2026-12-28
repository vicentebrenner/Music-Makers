import { Bell, BellRing } from 'lucide-react'
import { api, tenta, type PerfilMusico } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

export function AvisaVagas() {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const caminho = `/musicos/usuario/${usuario!.id}`
  const { dados } = useBusca<PerfilMusico>(caminho)
  if (!dados?.instrumentosPrincipais) return null

  const ligado = Boolean(dados.avisaVagas)
  const troca = async () => {
    await tenta(api('POST', `${caminho}/completo`, { avisaVagas: !ligado }))
    void memoria.invalidateQueries({ queryKey: [caminho] })
  }
  const Icone = ligado ? BellRing : Bell
  return (
    <button aria-pressed={ligado} className="flex min-h-13 items-center gap-2 rounded-2xl bg-aba px-4 font-bold whitespace-nowrap transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta" onClick={troca}>
      <Icone size={18} className="shrink-0" /> {t.vagas.meAvise}
    </button>
  )
}
