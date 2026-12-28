import { Copyright, HeartHandshake, Mail } from 'lucide-react'
import { Documento } from '../componentes/Documento'
import { usePreferencias } from '../preferencias/contexto'

export function Termos() {
  const { t } = usePreferencias()
  return <Documento {...t.termos} icones={[HeartHandshake, Copyright, Mail]} />
}
