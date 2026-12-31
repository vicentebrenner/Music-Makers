import { agora, chave, diaDe, diaPorExtenso, hora, somaDias } from '../agenda/datas'
import type { Aviso } from '../api/cliente'
import type { Idioma } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'

// Também usado pelo service worker, para a notificação no aparelho
export const destino = ({ tipo, alvoId, pessoaId }: Aviso) => {
  switch (tipo) {
    case 'CONVITE':
    case 'CANDIDATURA_APROVADA':
    case 'COMUNICADO':
    case 'FORA_DO_AR':
    case 'DENUNCIA':
      return '/painel'
    case 'CONVITE_ACEITO':
      return `/banda?pessoa=${pessoaId}`
    case 'CONVITE_RECUSADO':
    case 'BANDA_PASSADA':
    case 'INTEGRANTE_SAIU':
    case 'SAIU_COM_CACHE':
      return '/banda'
    case 'CANDIDATURA':
      return `/vagas/${alvoId}?pessoa=${pessoaId}`
    case 'VAGA':
      return `/vagas?aba=procurar&vaga=${alvoId}`
    case 'CANDIDATURA_RECUSADA':
      return '/vagas?aba=minhas'
    case 'NEGOCIACAO_PASSO':
    case 'NEGOCIACAO_PARADA':
      return `/negociacoes?negocio=${alvoId}`
    case 'EVENTO_CANCELADO':
      return '/agenda'
    default:
      return `/agenda/${alvoId}`
  }
}

function lembrete(quando: string, t: Textos) {
  const [dia, hoje] = [diaDe(quando), diaDe(agora())]
  if (dia === hoje) return t.avisos.lembretes.hoje
  return dia === chave(somaDias(new Date(`${hoje}T12:00`), 1)) ? t.avisos.lembretes.amanha : t.avisos.lembretes.outro
}

export function texto({ tipo, resposta, banda, pessoa, assunto, quando }: Aviso, t: Textos) {
  // Evento sem nome chega com o tipo no lugar
  const partes: Record<string, string | null> = { banda, pessoa: pessoa ?? t.avisos.alguem, assunto: t.agenda.tipos[assunto as keyof Textos['agenda']['tipos']] ?? assunto }
  const frase = tipo === 'PRESENCA' ? t.avisos.respostas[resposta!] : tipo === 'EVENTO_LEMBRETE' ? lembrete(quando!, t) : t.avisos.tipos[tipo]
  // "da banda Banda Aurora" fica "da Banda Aurora"
  const semRepetir = /^banda\s/i.test(banda ?? '') ? frase.replace('banda {banda}', '{banda}') : frase
  return semRepetir.replace(/\{(\w+)\}/g, (_, nome) => partes[nome] ?? '')
}

export const data = ({ tipo, quando }: Aviso, t: Textos, idioma: Idioma) =>
  quando && `${tipo === 'EVENTO_MUDOU' ? `${t.avisos.agora} ` : ''}${diaPorExtenso(quando, idioma)}, ${hora(quando, idioma)}`
