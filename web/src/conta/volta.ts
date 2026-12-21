// Quem veio se candidatar passa por cadastro e login e volta para a mesma vaga
const chave = 'volta'

export const guardaVolta = (caminho: string) => localStorage.setItem(chave, caminho)
export const esqueceVolta = () => localStorage.removeItem(chave)

export function volta() {
  const caminho = localStorage.getItem(chave)
  return caminho?.match(/^\/v\/\d+$/) ? caminho : '/painel'
}
