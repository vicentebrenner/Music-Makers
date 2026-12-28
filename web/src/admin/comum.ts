import { estiloLeve } from '../componentes/estilos'

export const botao = `${estiloLeve} bg-fundo !min-h-10 !px-4 text-[15px]`
export const TIPOS = { MUSICO: 'Músico', BANDA: 'Banda', VAGA: 'Vaga', CANDIDATURA: 'Candidatura' }

const formato = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' })
export const quando = (instante: string) => formato.format(new Date(instante))
