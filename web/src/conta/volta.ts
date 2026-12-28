// Quem veio por uma vaga, uma página ou um convite passa por cadastro e login e volta para lá
const chave = 'volta'

export const guardaVolta = (caminho: string) => localStorage.setItem(chave, caminho)
export const esqueceVolta = () => localStorage.removeItem(chave)

// Convite aceito já dá uma banda: não faz sentido pedir para criar outra antes
export const veioDeConvite = () => volta().startsWith('/c/')

export function volta() {
  const caminho = localStorage.getItem(chave)
  return caminho?.match(/^\/(v\/\d+|[bcm]\/[\w.-]+)$/) ? caminho : '/painel'
}
