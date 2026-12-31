import type { TipoConta } from '../api/cliente'

// Quem veio por uma vaga, uma página, um convite ou um botão de e-mail passa por cadastro e login e volta para lá
const chave = 'volta'

export const guardaVolta = (caminho: string) => localStorage.setItem(chave, caminho)
export const esqueceVolta = () => localStorage.removeItem(chave)

// Convite aceito já dá uma banda: não faz sentido pedir para criar outra antes
export const veioDeConvite = () => volta().startsWith('/c/')

const vale = (caminho: string | null) => caminho?.match(/^\/(v\/\d+|[bcm]\/[\w.-]+|agenda\/\d+\?resposta=\w+|configuracoes\?emails|(agenda|vagas)(\/\d+)?|repertorio|caixa|banda|historico|perfil|configuracoes)$/)

export function volta() {
  const caminho = localStorage.getItem(chave)
  return vale(caminho) ? caminho! : '/painel'
}

// Botão de e-mail aberto sem a conta: entra e volta para ele
export const guardaSeDoEmail = (caminho: string) => {
  if (caminho.includes('?') && vale(caminho)) guardaVolta(caminho)
}

// O e-mail de quem criou a conta aqui: confirmado neste aparelho, entra direto
export const guardaCadastro = (email: string) => localStorage.setItem('cadastro', email)
export const doCadastro = () => localStorage.getItem('cadastro') ?? undefined
export const esqueceCadastro = () => localStorage.removeItem('cadastro')

// Para onde vai quem acabou de entrar
export const destino = (pronto: boolean) => (pronto || veioDeConvite() ? volta() : '/comeco')

// A sessão acabou sozinha: a tela de entrar explica, e a pessoa volta para onde estava
let caiu = false
export const sessaoCaiu = () => caiu
export const marcaQueda = (sim: boolean) => void (caiu = sim)

// Quem disse se é gestor ou músico no cadastro e seguiu pelo Google não precisa responder de novo no primeiro acesso
let escolhido: TipoConta | undefined
export const tipoEscolhido = () => escolhido
export const guardaTipo = (tipo: TipoConta) => void (escolhido = tipo)
