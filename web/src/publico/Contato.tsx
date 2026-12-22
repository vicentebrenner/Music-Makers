import { Mail, MessageCircle } from 'lucide-react'
import { linkDoWhatsApp } from './linkContato'

const estilo = 'inline-flex min-h-11 items-center gap-2 font-bold underline break-all'

export function Contato({ email, whatsapp }: { email: string | null; whatsapp: string | null }) {
  if (!email && !whatsapp) return null
  return (
    <div className="mt-3 flex flex-wrap gap-x-6">
      {whatsapp && (
        <a className={estilo} href={linkDoWhatsApp(whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={20} className="shrink-0" /> {whatsapp}</a>
      )}
      {email && <a className={estilo} href={`mailto:${email}`}><Mail size={20} className="shrink-0" /> {email}</a>}
    </div>
  )
}
