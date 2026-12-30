// Botão de liga e desliga
export function Liga({ rotulo, name, ligado, aoMudar }: { rotulo: string; name?: string; ligado: boolean; aoMudar: (ligado: boolean) => void }) {
  return (
    <>
      {name && ligado && <input type="hidden" name={name} value="sim" />}
      <button type="button" role="switch" aria-checked={ligado} className="group flex min-h-13 w-full items-center justify-between gap-4 text-left font-semibold" onClick={() => aoMudar(!ligado)}>
        {rotulo}
        <span className="h-8 w-14 shrink-0 rounded-full bg-suave/40 p-1 transition-colors group-aria-checked:bg-botao"><i className="block size-6 rounded-full bg-white shadow transition-[translate] group-aria-checked:translate-x-6 group-aria-checked:bg-botao-tinta" /></span>
      </button>
    </>
  )
}
