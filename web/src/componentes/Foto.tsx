const enderecoDaFoto = (foto: string) => `/api/publico/fotos/${foto}.jpg`

type Props = { foto?: string | null; banda?: boolean; className?: string }

// A foto da pessoa ou da banda. Sem foto, uma silhueta
export function Foto({ foto, banda, className = 'size-12' }: Props) {
  if (foto) return <img src={enderecoDaFoto(foto)} alt="" className={`shrink-0 rounded-full bg-aba object-cover ${className}`} />
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor" className={`shrink-0 rounded-full bg-(--vulto-fundo) text-(--vulto) ${className}`}>
      {banda ? (
        <>
          <g opacity=".55">
            <circle cx="12" cy="20" r="5" /><path d="M2.5 49V33c0-5.5 4-7 9.5-7s9.5 1.5 9.5 7v16z" />
            <circle cx="36" cy="20" r="5" /><path d="M26.5 49V33c0-5.5 4-7 9.5-7s9.5 1.5 9.5 7v16z" />
          </g>
          <g stroke="var(--vulto-fundo)" strokeWidth="1.5">
            <circle cx="24" cy="16" r="6.8" /><path d="M11 49V33.7c0-7.5 5.5-9.5 13-9.5s13 2 13 9.5V49z" />
          </g>
        </>
      ) : (
        <><circle cx="24" cy="18.5" r="8.5" /><path d="M7 48c0-11 7-17 17-17s17 6 17 17z" /></>
      )}
    </svg>
  )
}
