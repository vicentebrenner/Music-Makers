import { MapPin, Music2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

export type DadosBanda = { nome: string; generoMusical: string | null; cidade: string | null; estado: string | null; foto?: string | null }

// A banda, quem convidou e os botões. Igual na página do link e no pop-up
export function Convite({ banda, texto, children }: { banda: DadosBanda; texto: string; children: ReactNode }) {
  const { t } = usePreferencias()
  return (
    <div className="grid justify-items-center gap-5 text-center">
      <Foto banda foto={banda.foto} className="size-28" />
      <div>
        <h1 className="text-[clamp(2rem,5vw,3rem)] break-words">{banda.nome}</h1>
        <p className="mt-3 text-apoio">{texto}</p>
      </div>
      <div className="text-left">
        <Informacoes className="grid-cols-[auto_auto]" itens={[[Music2, t.perfil.estilo, banda.generoMusical], [MapPin, t.perfil.cidade, lugar(banda)]]} />
      </div>
      {children}
    </div>
  )
}
