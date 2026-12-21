import { Mail, MessageCircle } from 'lucide-react'

const estilo = 'inline-flex min-h-11 items-center gap-2 font-bold underline break-all'

export function Contato({ email, whatsapp }: { email: string | null; whatsapp: string | null }) {
  const numero = whatsapp?.replace(/\D/g, '') ?? ''
  if (!email && !numero) return null
  return (
    <div className="mt-3 flex flex-wrap gap-x-6">
      {numero && (
        <a className={estilo} href={`https://wa.me/${numero.length <= 11 ? `55${numero}` : numero}`} target="_blank" rel="noreferrer"><MessageCircle size={20} className="shrink-0" /> {whatsapp}</a>
      )}
      {email && <a className={estilo} href={`mailto:${email}`}><Mail size={20} className="shrink-0" /> {email}</a>}
    </div>
  )
}
