const enderecoDaFoto = (foto: string) => `/api/publico/fotos/${foto}.jpg`

// A foto da pessoa ou da banda. Sem foto, a primeira letra do nome
export function Inicial({ nome, foto, className = 'size-12 text-lg' }: { nome: string; foto?: string | null; className?: string }) {
  if (foto) return <img src={enderecoDaFoto(foto)} alt="" className={`shrink-0 rounded-full bg-aba object-cover ${className}`} />
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-destaque font-[850] text-destaque-tinta uppercase ${className}`}>{nome[0]}</span>
}
