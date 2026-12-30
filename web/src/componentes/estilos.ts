export const estiloBotao =
  'inline-flex min-h-12 items-center gap-2 rounded-lg bg-botao px-6 font-bold whitespace-nowrap text-botao-tinta transition-colors hover:bg-[color-mix(in_srgb,var(--botao),#fff_12%)]'

// Botão só com a borda
export const estiloContorno =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-linha px-5 font-bold whitespace-nowrap transition-colors hover:border-suave'

// Botão secundário. A cor do fundo depende de onde ele está
export const estiloLeve =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 font-bold transition-opacity hover:opacity-75 disabled:opacity-60'

export const estiloIcone = 'grid size-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-fundo'

export const estiloCampo =
  'h-13 w-full rounded-lg border border-linha bg-aba px-4 text-base transition-colors outline-none focus:border-marca group-data-tentou/form:invalid:border-erro-tinta'

// Um de vários para marcar: instrumentos, estilos
export const estiloEscolha = 'min-h-11 rounded-lg border border-linha bg-aba px-4 font-semibold transition-colors aria-pressed:border-transparent aria-pressed:bg-botao aria-pressed:text-botao-tinta'

export const estiloCaixinha = 'caixinha size-6 shrink-0 cursor-pointer appearance-none rounded-md border-2 border-suave bg-fundo transition-colors group-data-tentou/form:invalid:border-erro-tinta checked:border-botao checked:bg-botao'
