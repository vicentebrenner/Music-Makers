export function Quadro({ nome, valor, detalhe }: { nome: string; valor: string; detalhe?: string }) {
  return (
    <section className="min-w-0 rounded-[28px] bg-aba p-5 max-sm:px-4">
      <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{nome}</h2>
      <strong className="mt-2 block text-[clamp(1.75rem,4vw,2.5rem)] leading-none font-[850] tracking-tight">{valor}</strong>
      {detalhe && <p className="mt-2 text-[15px] text-wrap text-suave">{detalhe}</p>}
    </section>
  )
}
