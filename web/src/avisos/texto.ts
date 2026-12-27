import { diaPorExtenso, hora } from '../agenda/datas'
import type { Aviso } from '../api/cliente'
import type { Idioma } from '../preferencias/contexto'
import type { Textos } from '../preferencias/pt'

// Também usado pelo service worker, para a notificação no aparelho
export const destino = ({ tipo, alvoId }: Aviso) => {
  switch (tipo) {
    case 'CONVITE':
    case 'CANDIDATURA_APROVADA':
    case 'COMUNICADO':
    case 'FORA_DO_AR':
    case 'DENUNCIA':
      return '/painel'
    case 'CONVITE_ACEITO':
    case 'CONVITE_RECUSADO':
      return '/banda'
    case 'CANDIDATURA':
    case 'VAGA':
      return `/vagas/${alvoId}`
    case 'CANDIDATURA_RECUSADA':
      return '/vagas?aba=minhas'
    case 'EVENTO_CANCELADO':
      return '/agenda'
    default:
      return `/agenda/${alvoId}`
  }
}

export function texto({ tipo, resposta, banda, pessoa, assunto, quando }: Aviso, t: Textos, idioma: Idioma) {
  const dia = quando && diaPorExtenso(quando, idioma)
  const partes: Record<string, string | null> = {
    banda,
    pessoa,
    // Evento sem nome chega com o tipo no lugar
    assunto: t.agenda.tipos[assunto as keyof Textos['agenda']['tipos']] ?? assunto,
    quando: dia && `${idioma === 'en' ? dia : dia[0].toLowerCase() + dia.slice(1)}, ${hora(quando, idioma)}`,
  }
  return (tipo === 'PRESENCA' ? t.avisos.respostas[resposta!] : t.avisos.tipos[tipo]).replace(/\{(\w+)\}/g, (_, nome) => partes[nome] ?? '')
}
