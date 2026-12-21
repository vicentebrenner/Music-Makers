// O banco guarda o nome em português (é o que as vagas comparam); a tela mostra no idioma escolhido
export const instrumentos: Record<string, string> = {
  Vocal: 'Vocals',
  'Backing Vocal': 'Backing vocals',
  Violão: 'Acoustic guitar',
  Guitarra: 'Electric guitar',
  Baixo: 'Bass',
  Bateria: 'Drums',
  Teclado: 'Keyboard',
  Piano: 'Piano',
  'Sanfona (Acordeon)': 'Accordion',
  Gaita: 'Harmonica',
  Saxofone: 'Saxophone',
  Trompete: 'Trumpet',
  Trombone: 'Trombone',
  Flauta: 'Flute',
  Clarinete: 'Clarinet',
  Violino: 'Violin',
  Violoncelo: 'Cello',
  Cavaquinho: 'Cavaquinho',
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

export const estados = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
