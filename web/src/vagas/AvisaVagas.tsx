import { Bell, BellRing } from 'lucide-react'
import { api, tenta, type PerfilMusico } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { estiloLeve } from '../componentes/estilos'
import { useSessao } from '../conta/contexto'
import { instrumentos, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

export function AvisaVagas() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const caminho = `/musicos/usuario/${usuario!.id}`
  const { dados } = useBusca<PerfilMusico>(caminho)
  if (!dados?.instrumentosPrincipais) return null

  const ligado = dados.avisaVagas
  const toca = new Intl.ListFormat(idioma, { type: 'disjunction' }).format(
    dados.instrumentosPrincipais.split(',').map((i) => noIdioma(i.trim(), instrumentos, idioma)),
  )
  const troca = async () => {
    await tenta(api('POST', `${caminho}/completo`, { avisaVagas: !ligado }))
    void memoria.invalidateQueries({ queryKey: [caminho] })
  }
  const Icone = ligado ? BellRing : Bell
  return (
    <section className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[28px] bg-aba p-5">
      <span className={`grid size-11 shrink-0 place-items-center rounded-full ${ligado ? 'bg-destaque text-destaque-tinta' : 'bg-fundo'}`}><Icone size={20} /></span>
      <div className="min-w-0 flex-1 basis-48">
        <h2 className="text-lg !leading-snug !font-bold !tracking-normal">{ligado ? t.vagas.avisoLigado : t.vagas.avisoDesligado}</h2>
        <p className="text-[15px] text-suave">{toca}{dados.estado && ` · ${dados.estado}`}</p>
      </div>
      <button className={`${estiloLeve} bg-fundo max-sm:w-full`} onClick={troca}>{ligado ? t.vagas.pararAviso : t.vagas.meAvise}</button>
    </section>
  )
}
