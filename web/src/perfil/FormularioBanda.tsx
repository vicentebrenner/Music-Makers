import { api, type Banda } from '../api/cliente'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { Campo, Formulario } from '../componentes/Formulario'
import { contato } from '../componentes/mascaras'
import { usePreferencias } from '../preferencias/contexto'
import { Estilos } from './Estilos'

type Props = { banda?: Banda; botao: string; aoSalvar: (id: number) => Promise<void> | void }

export function FormularioBanda({ banda, botao, aoSalvar }: Props) {
  const { t } = usePreferencias()
  return (
    <Formulario
      botao={botao}
      enviar={async (dados) => {
        const { id } = await (banda ? api<Banda>('PUT', `/bandas/${banda.id}`, dados) : api<Banda>('POST', '/bandas', dados))
        await aoSalvar(id)
      }}
    >
      <Campo rotulo={t.perfil.nomeBanda} name="nome" defaultValue={banda?.nome} maxLength={255} />
      <Estilos obrigatorio name="generoMusical" inicial={banda?.generoMusical} maximo={100} />
      <CidadeEstado cidade={banda?.cidade} estado={banda?.estado} />
      {/* Banda nova começa só com o básico */}
      {banda && <Campo rotulo={t.perfil.contato} dica={t.perfil.dicaContato} name="contato" mascara={contato} defaultValue={banda.contato ?? ''} maxLength={255} required={false} />}
    </Formulario>
  )
}
