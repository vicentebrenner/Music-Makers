import { CircleHelp } from 'lucide-react'
import { useRef, useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { Suspenso } from './Suspenso'

// O "?" ao lado do que não dá para perceber sozinho
export function Ajuda({ texto }: { texto: string }) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <button ref={botao} type="button" className="grid size-11 shrink-0 place-items-center rounded-full text-suave" aria-label={t.ajuda} title={t.ajuda} aria-haspopup="dialog" aria-expanded={aberta} onClick={() => setAberta(true)}><CircleHelp size={20} /></button>
      {aberta && <Suspenso ancora={botao} rotulo={t.ajuda} aoFechar={() => setAberta(false)}><p className="max-w-xs p-3 text-wrap max-md:max-w-none">{texto}</p></Suspenso>}
    </>
  )
}
