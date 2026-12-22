import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'
import { usePreferencias } from '../preferencias/contexto'
import { estiloIcone } from './estilos'

export function Voltar({ para, nome }: { para: string; nome: string }) {
  const { t } = usePreferencias()
  const rotulo = `${t.voltarPara} ${nome}`
  return <Link to={para} className={`${estiloIcone} mb-4 bg-aba`} title={rotulo} aria-label={rotulo}><ArrowLeft size={20} /></Link>
}
