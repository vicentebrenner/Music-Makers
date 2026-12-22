import { usePreferencias } from '../preferencias/contexto'

export function Carregando({ quantos = 4, className = 'lg:grid-cols-2' }: { quantos?: number; className?: string }) {
  const { t } = usePreferencias()
  return (
    <div role="status" aria-label={t.carregando} className={`demora grid gap-3 ${className}`}>
      {Array.from({ length: quantos }, (_, i) => <i key={i} className="h-32 animate-pulse rounded-[28px] bg-aba" />)}
    </div>
  )
}
