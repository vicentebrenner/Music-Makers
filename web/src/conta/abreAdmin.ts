import { api } from '../api/cliente'

// O endereço secreto só vem na hora de abrir, e nunca fica guardado
export const abreAdmin = async () => location.assign((await api<{ caminho: string }>('GET', '/sessao/admin')).caminho)
