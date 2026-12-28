import { Megaphone, Users, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Opcao } from '../componentes/Opcao'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { useBanda } from './contexto'
import { NovaBanda } from './NovaBanda'

export function SemBanda({ Icone = Users }: { Icone?: LucideIcon }) {
  const { t } = usePreferencias()
  const { escolhe } = useBanda()
  const [criando, setCriando] = useState(false)
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <div className="lg:col-span-2"><Vazio Icone={Icone} texto={t.painel.semBanda} /></div>
      <Opcao Icone={Users} nome={t.banda.criarMinha} texto={t.banda.criarTexto} aoClicar={() => setCriando(true)} />
      <Opcao Icone={Megaphone} nome={t.banda.procurar} texto={t.banda.procurarTexto} para="/vagas" />
      {criando && <NovaBanda titulo={t.banda.criarMinha} escolhe={escolhe} aoFechar={() => setCriando(false)} />}
    </div>
  )
}
