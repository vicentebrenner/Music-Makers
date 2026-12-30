import { Guitar, UsersRound } from 'lucide-react'
import type { TipoConta } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { guardaTipo } from './volta'

const icones = { GESTOR: UsersRound, MUSICO: Guitar }

export function QuemE({ atual, aoEscolher }: { atual?: TipoConta; aoEscolher: (tipo: TipoConta) => void }) {
  const { t } = usePreferencias()
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(['GESTOR', 'MUSICO'] as const).map((tipo) => {
        const Icone = icones[tipo]
        return (
          <button
            key={tipo}
            type="button"
            aria-pressed={atual === tipo}
            className="flex items-center gap-4 rounded-xl border border-linha bg-aba p-5 text-left text-tinta transition-[border-color,translate] hover:-translate-y-0.5 hover:border-marca aria-pressed:border-marca sm:grid sm:gap-8 sm:p-6"
            onClick={() => {
              guardaTipo(tipo)
              aoEscolher(tipo)
            }}
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-(--t-selo) text-(--t-selo-tinta)"><Icone size={24} /></span>
            <span><b className="block text-xl tracking-tight">{t.conta.tipos[tipo]}</b><span className="mt-0.5 block text-[15px] text-suave">{t.conta.tiposTexto[tipo]}</span></span>
          </button>
        )
      })}
    </div>
  )
}
