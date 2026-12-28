import type { Vaga } from '../api/cliente'

export const prazoDa = ({ dataLimite }: Vaga, idioma: string) => dataLimite && new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'long' }).format(new Date(`${dataLimite}T12:00`))
