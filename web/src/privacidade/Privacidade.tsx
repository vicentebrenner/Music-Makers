import { Download, EyeOff, HeartHandshake } from 'lucide-react'
import { Documento } from '../componentes/Documento'
import { usePreferencias } from '../preferencias/contexto'

export function Privacidade() {
  const { t } = usePreferencias()
  return <Documento {...t.privacidade} icones={[HeartHandshake, EyeOff, Download]} />
}
