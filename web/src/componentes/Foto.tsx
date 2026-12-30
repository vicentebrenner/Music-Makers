const enderecoDaFoto = (foto: string) => `/api/publico/fotos/${foto}.jpg`

type Props = { foto?: string | null; className?: string }

// A foto da pessoa ou da banda. Sem foto, uma silhueta, igual para todos
export function Foto({ foto, className = 'size-12' }: Props) {
  if (foto) return <img src={enderecoDaFoto(foto)} alt="" className={`shrink-0 rounded-full bg-aba object-cover ${className}`} />
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor" className={`shrink-0 rounded-full bg-(--vulto-fundo) text-(--vulto) ${className}`}>
      <circle cx="24" cy="18.5" r="8.5" /><path d="M7 48c0-11 7-17 17-17s17 6 17 17z" />
    </svg>
  )
}
