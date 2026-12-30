import type { Idioma } from '../preferencias/contexto'

// O banco guarda o nome em português (é o que as vagas comparam); a tela mostra no idioma escolhido
// Os oito primeiros são os mais usados
export const instrumentos: Record<string, string> = {
  Vocal: 'Vocals',
  Violão: 'Acoustic guitar',
  Guitarra: 'Electric guitar',
  Baixo: 'Bass',
  Bateria: 'Drums',
  Teclado: 'Keyboard',
  Acordeon: 'Accordion',
  Cavaquinho: 'Cavaquinho',
  'Backing Vocal': 'Backing vocals',
  Piano: 'Piano',
  'Gaita de Boca': 'Harmonica',
  Saxofone: 'Saxophone',
  Trompete: 'Trumpet',
  Trombone: 'Trombone',
  Flauta: 'Flute',
  Clarinete: 'Clarinet',
  Violino: 'Violin',
  Violoncelo: 'Cello',
  Ukulele: 'Ukulele',
  Banjo: 'Banjo',
  Percussão: 'Percussion',
  'DJ / Controladora': 'DJ',
  Outro: 'Other',
}

export const niveis: Record<string, string> = {
  Iniciante: 'Beginner',
  Intermediário: 'Intermediate',
  Avançado: 'Advanced',
  Profissional: 'Professional',
}

export const noIdioma = (texto: string, em: Record<string, string>, idioma: Idioma) => (idioma === 'en' ? (em[texto] ?? texto) : texto)

// A função é livre, mas quem entra na banda já vem com os instrumentos do perfil
const funcoes: Record<string, string> = { ...instrumentos, Voz: 'Vocals', Fundador: 'Founder', Músico: 'Musician' }
export const funcaoNoIdioma = (funcao: string, idioma: Idioma) => funcao.split(', ').map((f) => noIdioma(f, funcoes, idioma)).join(', ')

// Para as listas de escolha
export const emItens = (opcoes: Record<string, string>, idioma: Idioma) => Object.keys(opcoes).map((valor) => ({ valor, nome: noIdioma(valor, opcoes, idioma) }))

export const lugar = ({ cidade, estado }: { cidade: string | null; estado: string | null }) => [cidade, estado].filter(Boolean).join(', ')

export const estados = Object.entries({
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás',
  MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco',
  PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina',
  SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
}).map(([valor, nome]) => ({ valor, nome, detalhe: valor }))
