import type { components } from './tipos'

type Esquemas = components['schemas']
export type Usuario = Omit<Esquemas['StatusResponse'], 'tema' | 'idioma'> & {
  tema: 'claro' | 'escuro' | null
  idioma: 'pt-BR' | 'en' | null
}
export type Banda = Esquemas['BandaResumo']
export type Convite = Esquemas['ConviteResponse']
export type PerfilMusico = Partial<Esquemas['PerfilCompletoResponseDTO']>
// Cada parte só vem para quem tem acesso a ela
export type Painel = {
  [Parte in keyof Esquemas['PainelResponse']]: (Parte extends 'proximo' ? Evento : Esquemas['PainelResponse'][Parte]) | null
}
export type Resposta = Esquemas['PresencaRequest']['resposta']
export type Evento = Omit<Esquemas['EventoResponse'], 'titulo' | 'local' | 'descricao' | 'minhaResposta' | 'pessoas'> & {
  titulo: string | null
  local: string | null
  descricao: string | null
  minhaResposta: Resposta | null
  pessoas: { nome: string; resposta: Resposta | null }[] | null
}
export type Agenda = { podeEditar: boolean; eventos: Evento[] }
export type Conflito = Esquemas['ConflitoResponse']
export type Calendario = { ativo: boolean; endereco: string | null }
export type TipoConta = 'GESTOR' | 'MUSICO'

export class ErroApi extends Error {
  readonly status: number
  constructor(status: number, mensagem = '') {
    super(mensagem)
    this.status = status
  }
}

// A sessão vai sozinha no cookie, que o JavaScript não consegue ler
export async function api<T = void>(metodo: 'GET' | 'POST' | 'PUT' | 'DELETE', caminho: string, corpo?: object) {
  const resposta = await fetch(`/api${caminho}`, {
    method: metodo,
    headers: { 'Accept-Language': document.documentElement.lang, ...(corpo && { 'Content-Type': 'application/json' }) },
    body: corpo && JSON.stringify(corpo),
  }).catch(() => {
    throw new ErroApi(0)
  })
  const dados = await resposta.json().catch(() => null)
  if (resposta.status === 401 && caminho !== '/sessao') dispatchEvent(new Event('sessao-expirada'))
  if (!resposta.ok) throw new ErroApi(resposta.status, dados?.message)
  return dados as T
}
