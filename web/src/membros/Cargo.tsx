import { Clock, Crown } from 'lucide-react'
import type { Integrante } from '../api/cliente'
import { Etiqueta } from '../componentes/Etiqueta'
import { usePreferencias } from '../preferencias/contexto'

// O dono também é gestor: a coroa diz quem pode excluir a banda
export function Cargo({ membro: { dono, gestor, gestorAte } }: { membro: Pick<Integrante, 'dono' | 'gestor' | 'gestorAte'> }) {
  const { t, idioma } = usePreferencias()
  if (!gestor) return null
  if (gestorAte) return <Etiqueta Icone={Clock} className="bg-(--t-selo) text-(--t-selo-tinta)">{t.membros.gestorAte} {new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'short' }).format(new Date(`${gestorAte}T12:00`))}</Etiqueta>
  return <Etiqueta className="bg-(--t-selo) text-(--t-selo-tinta)">{t.membros.gestor}{dono && <Crown size={16} role="img" aria-label={t.membros.dono} />}</Etiqueta>
}
