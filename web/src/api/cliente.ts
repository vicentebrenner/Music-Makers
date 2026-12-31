import type { components } from './tipos'

type Esquemas = components['schemas']
export type Usuario = Omit<Esquemas['StatusResponse'], 'idioma' | 'foto'> & {
  palcoEscondido: string
  foto: string | null
  idioma: 'pt-BR' | 'en' | null
}
export type Banda = Omit<Esquemas['BandaResumo'], 'foto' | 'cor'> & { foto?: string | null; cor?: string | null }
export type Convite = Esquemas['ConviteResponse']
export type PerfilMusico = Partial<Esquemas['PerfilCompletoResponseDTO']>
// Cada parte só vem para quem tem acesso a ela
export type Painel = {
  [Parte in keyof Omit<Esquemas['PainelResponse'], 'depois' | 'semSetlist'>]: (Parte extends 'proximo' ? Evento : Esquemas['PainelResponse'][Parte]) | null
} & {
  depois: Evento[] | null
  semSetlist: { id: number; titulo: string | null; inicio: string } | null
}
export type Resposta = Esquemas['PresencaRequest']['resposta']
export type Evento = Omit<Esquemas['EventoResponse'], 'titulo' | 'local' | 'descricao' | 'minhaResposta' | 'pessoas' | 'chegada' | 'passagem'> & {
  titulo: string | null
  // Hora do relógio da banda: 18:00:00
  chegada: string | null
  passagem: string | null
  local: string | null
  descricao: string | null
  musicas: number
  minhaResposta: Resposta | null
  pessoas: { nome: string; foto: string | null; resposta: Resposta | null }[] | null
}
export type Agenda = { podeEditar: boolean; eventos: Evento[] }
export type Conflito = Esquemas['ConflitoResponse']
export type Pendencias = Esquemas['PendenciasResponse']
export type SituacaoFeedback = Esquemas['FeedbackResponse']
export type Calendario = { ativo: boolean; endereco: string | null }
export type Modulo = 'agenda' | 'financeiro' | 'membros' | 'repertorio' | 'negociacoes'
export type MinhaBanda = { banda: Banda; gestor: boolean; dono: boolean; funcao: string | null; modulos: Modulo[] }
export type Integrante = Omit<Esquemas['IntegranteResponse'], 'funcao' | 'foto' | 'permissoes' | 'gestorAte'> & { foto: string | null; gestorAte: string | null; funcao: string | null; permissoes: Record<Modulo, boolean> | null }
export type Arquivo = Omit<Esquemas['ArquivoResponse'], 'instrumento' | 'tipo'> & { tipo: Esquemas['ArquivoResponse']['tipo'] | 'AUDIO'; instrumento: string | null }
export type StatusMusica = 'NOVA' | 'EM_ESTUDO' | 'PRONTA'
export type MusicaAchada = Esquemas['MusicaAchadaResponse'] & { capa: string | null }
// Sem acesso ao repertório, os arquivos não vêm
export type Musica = Pick<Esquemas['MusicaResponse'], 'id' | 'nome' | 'versao'> & {
  origem: string | null
  status: StatusMusica
  tom: string | null
  bpm: number | null
  duracao: number | null
  link: string | null
  // Código da capa no Deezer
  capa: string | null
  letra: string | null
  arquivos: Arquivo[] | null
}
export type DadosSetlist = { podeEditar: boolean; musicas: Musica[] }
export type Lancamento = Omit<Esquemas['FinanceiroResponse'], 'tipo' | 'status' | 'descricao' | 'evento' | 'pessoa'> & {
  tipo: 'RECEITA' | 'DESPESA'
  status: 'PAGO' | 'PENDENTE'
  descricao: string | null
  evento: Pick<Evento, 'id' | 'tipo' | 'titulo' | 'inicio'> | null
  // Quem recebeu a parte do cachê
  pessoa: { id: number; nome: string; foto: string | null } | null
}
// Sem acesso ao caixa, só vem a parte da própria pessoa
export type DadosCache = {
  podeEditar: boolean
  entrou: number | null
  gastos: number | null
  partes: { lancamentoId: number; usuarioId: number; nome: string; valor: number; pago: boolean }[]
  pessoas: { usuarioId: number; nome: string }[] | null
}
export type Combina = Esquemas['CompatibilidadeResponse']
export type StatusVaga = 'ABERTA' | 'PAUSADA' | 'PREENCHIDA'
export type StatusCandidatura = 'PENDENTE' | 'APROVADO' | 'REJEITADO'
type Local = { cidade: string | null; estado: string | null }
// combina e candidatura são de quem procura; pendentes, de quem publicou
export type Vaga = Pick<Esquemas['VagaResponse'], 'id' | 'titulo' | 'instrumento' | 'quantidade' | 'aberta'> & Local & {
  descricao: string | null
  nivel: string | null
  dataLimite: string | null
  pagamento: 'CACHE' | 'COMBINAR' | 'SEM_CACHE' | null
  ensaios: string | null
  status: StatusVaga
  banda: { id: number; nome: string; generoMusical: string | null; endereco: string | null; cor: string | null; foto: string | null }
  combina: Combina | null
  candidatura: { id: number; status: StatusCandidatura } | null
  pendentes: number | null
  // Até três de quem espera resposta, só na lista da banda
  candidatos: { nome: string; foto: string | null }[] | null
}
export type PerfilPublico = Pick<Esquemas['PerfilPublicoResponse'], 'nome' | 'publico' | 'instrumentos' | 'videos'> & Local & {
  // Diz que há contato, sem mostrar qual, para quem está sem conta
  temContato: boolean
  bandas: { nome: string; endereco: string; foto: string | null; funcao: string | null }[]
  foto: string | null
  cor: string | null
  username: string | null
  nivel: string | null
  estilos: string | null
  biografia: string | null
  email: string | null
  whatsapp: string | null
}
export type Candidatura = {
  id: number
  status: StatusCandidatura
  mensagem: string | null
  vaga: Vaga | null
  perfil: PerfilPublico | null
  usuarioId: number | null
  combina: Combina | null
}
export type BandaPublica = Pick<Esquemas['BandaPublicaResponse'], 'nome' | 'publica' | 'videos' | 'vagas'> & Local & {
  foto: string | null
  cor: string | null
  generoMusical: string | null
  descricao: string | null
  contato: string | null
  integrantes: { nome: string; foto: string | null; funcao: string | null; username: string | null }[]
  shows: { titulo: string | null; inicio: string; local: string | null }[]
}
export type PaginaDaBanda = { nome: string; publica: boolean; endereco: string | null; descricao: string | null; videos: string | null }
type DaNegociacao = {
  etapa: 'CONTATO' | 'PROPOSTA' | 'NEGOCIANDO' | 'RESERVADA' | 'FECHADO' | 'PERDIDA'
  motivo: 'PRECO' | 'DATA' | 'SEM_RESPOSTA' | 'OUTRO' | null
}
export type Negociacao = DaNegociacao & {
  id: number
  versao: number
  titulo: string
  contratante: string | null
  telefone: string | null
  dia: string | null
  valor: number | null
  proximoPasso: string | null
  proximoEm: string | null
  anotacoes: string | null
  mudouEm: string
  fechouEm: string | null
  // O show criado ao fechar
  eventoId: number | null
  ocupada: boolean
}
export type PassagemDaNegociacao = DaNegociacao & { pessoa: string | null; criadoEm: string }
export type Aviso = Pick<Esquemas['AvisoItem'], 'id' | 'tipo' | 'lido' | 'criadoEm'> & {
  // null: quem avisa é o próprio app
  bandaId: number | null
  banda: string | null
  pessoaId: number | null
  pessoa: string | null
  foto: string | null
  alvoId: number | null
  assunto: string | null
  quando: string | null
  resposta: Resposta | null
}
type Pessoa = { id: number; nome: string; foto: string | null }
export type TelaDoHistorico = 'AGENDA' | 'REPERTORIO' | 'CAIXA' | 'BANDA' | 'VAGAS' | 'NEGOCIACOES'
export type Registro = Pick<Esquemas['Registro'], 'id' | 'tipo' | 'criadoEm'> & {
  // null: a conta foi excluída
  pessoa: Pessoa | null
  alvo: string | null
  item: string | null
  quando: string | null
  mudancas: { campo: string; de: string | null; para: string | null }[]
}
export type PaginaDoHistorico = { itens: Registro[]; temMais: boolean; pessoas: Pessoa[] }
export type TipoConta = 'GESTOR' | 'MUSICO'

export class ErroApi extends Error {
  readonly status: number
  constructor(status: number, mensagem = '') {
    super(mensagem)
    this.status = status
  }
}

// A área de admin tem a própria API, dentro do endereço secreto dela
let raiz = '/api'
export const usaApi = (endereco: string) => void (raiz = endereco)

// A sessão vai sozinha no cookie, que o JavaScript não consegue ler
export async function api<T = void>(metodo: 'GET' | 'POST' | 'PUT' | 'DELETE', caminho: string, corpo?: object | Blob) {
  const resposta = await fetch(`${raiz}${caminho}`, {
    method: metodo,
    headers: { 'Accept-Language': document.documentElement.lang, ...(corpo && { 'Content-Type': corpo instanceof Blob ? corpo.type : 'application/json' }) },
    body: corpo instanceof Blob ? corpo : corpo && JSON.stringify(corpo),
  }).catch(() => {
    throw new ErroApi(0)
  })
  const dados = await resposta.json().catch(() => null)
  if (resposta.status === 401 && caminho !== '/sessao') dispatchEvent(new Event('sessao-expirada'))
  if (!resposta.ok) throw new ErroApi(resposta.status, dados?.message)
  return dados as T
}

// Para o toque que não tem formulário onde mostrar o erro
export const tenta = (acao: Promise<unknown>) =>
  acao.then(() => {}, (e) => void dispatchEvent(new CustomEvent('falhou', { detail: e instanceof ErroApi ? e.message : '' })))
