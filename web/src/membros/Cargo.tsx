import { Clock, Crown } from 'lucide-react'
import type { Integrante } from '../api/cliente'
import { Etiqueta } from '../componentes/Etiqueta'
import { usePreferencias } from '../preferencias/contexto'

// Dono, gestor ou gestor até um dia
export function Cargo({ membro: { dono, gestor, gestorAte } }: { membro: Pick<Integrante, 'dono' | 'gestor' | 'gestorAte'> }) {
  const { t, idioma } = usePreferencias()
  if (dono) return <Etiqueta Icone={Crown} className="bg-botao text-botao-tinta">{t.membros.dono}</Etiqueta>
  if (!gestor) return null
  if (!gestorAte) return <Etiqueta className="bg-botao text-botao-tinta">{t.membros.gestor}</Etiqueta>
  return <Etiqueta Icone={Clock} className="bg-(--t-selo) text-(--t-selo-tinta)">{t.membros.gestorAte} {new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'short' }).format(new Date(`${gestorAte}T12:00`))}</Etiqueta>
}
