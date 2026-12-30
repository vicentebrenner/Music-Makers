import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { usePreferencias } from '../preferencias/contexto'
import { Compartilhar, estiloPequeno } from './Compartilhar'
import { Liga } from './Liga'

type Props = { ligada: boolean; titulo: string; caminho?: string; quemVe: string; aoMudar: (ligada: boolean) => Promise<unknown> }

// A chave que abre a página para todo mundo, com o endereço à mão. Desligada, só a própria pessoa consegue ver
export function PaginaPublica({ ligada, titulo, caminho, quemVe, aoMudar }: Props) {
  const { t } = usePreferencias()
  // Muda na hora; se não der certo, volta
  const [indo, setIndo] = useState<boolean>()
  const agora = indo ?? ligada
  return (
    <section className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl bg-aba px-5 py-3 sm:px-6">
      <div className="min-w-0 flex-1 basis-72">
        <Liga
          rotulo={`${t.publico.pagina}: ${agora ? t.pagina.ligada : t.pagina.desligada}`}
          ligado={agora}
          aoMudar={async (nova) => {
            setIndo(nova)
            await aoMudar(nova)
            setIndo(undefined)
          }}
        />
        <p className="pb-1 text-[15px] text-wrap break-words text-suave">{ligada && caminho ? location.host + caminho : quemVe}</p>
      </div>
      {caminho && (
        <div className="flex flex-wrap gap-2">
          <Link className={`${estiloPequeno} bg-fundo`} to={caminho}><ExternalLink size={17} /> {t.perfil.verPagina}</Link>
          {ligada && <Compartilhar className={`${estiloPequeno} bg-fundo`} titulo={titulo} caminho={caminho} />}
        </div>
      )}
    </section>
  )
}
