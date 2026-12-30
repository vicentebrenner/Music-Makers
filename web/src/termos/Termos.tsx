import { Ban, Copyright, FileMusic, Flag, Gavel, Handshake, HeartHandshake, LogOut, Mail, RefreshCw, Server, UserRound, UsersRound } from 'lucide-react'
import { Documento } from '../componentes/Documento'
import { usePreferencias } from '../preferencias/contexto'

export function Termos() {
  const { t } = usePreferencias()
  return <Documento {...t.termos} icones={[UsersRound, UserRound, Ban, FileMusic, Flag, Gavel, Handshake, Server, LogOut, RefreshCw]} iconesDoResumo={[HeartHandshake, Copyright, Mail]} />
}
