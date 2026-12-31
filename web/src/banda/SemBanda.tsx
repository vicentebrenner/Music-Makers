import { Megaphone, UserRound, Users, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import type { PerfilMusico } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Opcao } from '../componentes/Opcao'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import type { ValorBanda } from './contexto'
import { NovaBanda } from './NovaBanda'

export function SemBanda({ Icone = Users, escolhe }: { Icone?: LucideIcon; escolhe: ValorBanda['escolhe'] }) {
  const { t } = usePreferencias()
  const { usuario } = useSessao()
  const { dados: perfil, sumiu } = useBusca<PerfilMusico>(`/musicos/usuario/${usuario!.id}`)
  const falta = sumiu || (perfil && !(usuario!.foto && perfil.biografia && perfil.instrumentosPrincipais && perfil.cidade))
  const [criando, setCriando] = useState(false)
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <div className="lg:col-span-2"><Vazio Icone={Icone} texto={t.painel.semBanda} /></div>
      <Opcao Icone={Users} nome={t.banda.criarMinha} texto={t.banda.criarTexto} aoClicar={() => setCriando(true)} />
      <Opcao Icone={Megaphone} nome={t.banda.procurar} texto={t.banda.procurarTexto} para="/vagas" />
      {falta && <div className="lg:col-span-2"><Opcao Icone={UserRound} nome={t.banda.completar} texto={t.banda.completarTexto} para="/perfil" /></div>}
      {criando && <NovaBanda titulo={t.banda.criarMinha} escolhe={escolhe} aoFechar={() => setCriando(false)} />}
    </div>
  )
}
