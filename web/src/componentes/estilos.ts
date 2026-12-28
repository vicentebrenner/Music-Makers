export const estiloBotao =
  'inline-flex min-h-12 items-center gap-2 rounded-full bg-botao px-6 font-bold whitespace-nowrap text-botao-tinta transition-colors hover:bg-[color-mix(in_srgb,var(--botao),#fff_12%)]'

// Botão só com a borda
export const estiloContorno =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-tinta/25 px-5 font-bold whitespace-nowrap transition-colors hover:border-tinta'

// Botão secundário. A cor do fundo depende de onde ele está
export const estiloLeve =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold transition-opacity hover:opacity-75 disabled:opacity-60'

export const estiloIcone = 'grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-fundo'

export const estiloCampo =
  'h-13 w-full rounded-2xl border-2 border-transparent bg-aba px-4 text-base transition-colors outline-none focus:border-tinta group-data-tentou/form:invalid:border-erro-tinta'

// Um de vários para marcar: instrumentos, estilos
export const estiloEscolha = 'min-h-11 rounded-full bg-aba px-4 font-semibold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta'

export const estiloCaixinha = 'caixinha size-6 shrink-0 cursor-pointer appearance-none rounded-lg border-2 border-suave bg-fundo transition-colors group-data-tentou/form:invalid:border-erro-tinta checked:border-destaque checked:bg-destaque'
