export const Inicial = ({ nome, className = 'size-12 text-lg' }: { nome: string; className?: string }) => (
  <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-destaque font-[850] text-destaque-tinta uppercase ${className}`}>{nome[0]}</span>
)
