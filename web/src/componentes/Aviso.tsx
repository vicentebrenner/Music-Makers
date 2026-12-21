export function Erro({ texto }: { texto: string }) {
  if (!texto) return null
  return (
    <p role="alert" className="rounded-2xl bg-erro px-4 py-3 text-erro-tinta">
      {texto}
    </p>
  )
}
