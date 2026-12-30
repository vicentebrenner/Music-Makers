import type { ReactNode } from 'react'
import { api } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Formulario } from '../componentes/Formulario'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Convite } from './Convite'

export type ConviteAberto = {
  banda: string
  generoMusical: string | null
  cidade: string | null
  estado: string | null
  foto: string | null
  cor: string | null
  convidou: string | null
  expiraEm: string
  jaParticipa: boolean
}

// Os botões mudam para quem ainda não tem conta, que os passa em children
export function PeloLink({ token, convite, aoEntrar, children }: { token: string; convite: ConviteAberto; aoEntrar: (bandaId: number) => void; children?: ReactNode }) {
  const { t, idioma } = usePreferencias()
  const { atualiza } = useSessao()
  const prazo = new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'long' }).format(new Date(convite.expiraEm))
  const texto = convite.jaParticipa ? t.convite.jaParticipa : convite.convidou ? `${convite.convidou} ${t.convite.convidou}` : t.convite.semNome
  return (
    <Convite banda={{ ...convite, nome: convite.banda }} texto={texto}>
      {children}
      {!children && !convite.jaParticipa && (
        <div className="w-full">
          <Formulario
            botao={t.convite.entrar}
            enviar={async () => {
              const { bandaId } = await api<{ bandaId: number }>('POST', `/convites/link/${encodeURIComponent(token)}/entrar`)
              localStorage.setItem('banda', String(bandaId))
              await atualiza()
              await memoria.invalidateQueries()
              aoEntrar(bandaId)
            }}
          />
        </div>
      )}
      {!convite.jaParticipa && <p className="text-[15px] text-suave">{t.convite.valeAte} {prazo}</p>}
    </Convite>
  )
}
