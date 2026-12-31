// A sessão pode acabar com um formulário aberto. O que foi escrito fica só na memória da página, até a mesma pessoa entrar de novo e abrir o mesmo formulário
let guardado: { onde: string; campos: Map<string, string> } | undefined

type Escrito = HTMLInputElement | HTMLTextAreaElement
const escritos = (form: HTMLFormElement) => [...form.querySelectorAll<Escrito>('textarea, input:not([type=hidden], [type=password], [type=file], [type=checkbox], [type=radio], [aria-hidden=true])')]
const rotulo = (campo: Escrito, i: number) => campo.labels?.[0]?.textContent || `${i}`
const lugar = (form: HTMLFormElement) => `${location.pathname} ${escritos(form).map(rotulo)[0]}`

export const lembraRascunho = (form: HTMLFormElement) => ({ onde: lugar(form), campos: new Map(escritos(form).map((c, i) => [rotulo(c, i), c.value])) })
export const guardaRascunho = (rascunho: typeof guardado) => void (guardado = rascunho)
export const esqueceRascunho = () => guardaRascunho(undefined)

export function devolveRascunho(form: HTMLFormElement) {
  if (!guardado || guardado.onde !== lugar(form)) return false
  const { campos } = guardado
  esqueceRascunho()
  escritos(form).forEach((campo, i) => {
    const texto = campos.get(rotulo(campo, i))
    if (!texto || texto === campo.value) return
    // Pelo caminho do navegador, para o React ver a mudança como se fosse digitada
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value')!.set!.call(campo, texto)
    campo.dispatchEvent(new Event('input', { bubbles: true }))
  })
  return true
}
