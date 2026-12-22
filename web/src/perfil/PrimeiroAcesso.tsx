import { Navigate } from 'react-router'
import { api, tenta } from '../api/cliente'
import { useSessao } from '../conta/contexto'
import { volta } from '../conta/volta'
import { PaginaConta } from '../conta/PaginaConta'
import { Convites } from '../painel/Convites'
import { usePreferencias } from '../preferencias/contexto'
import { FormularioBanda } from './FormularioBanda'
import { FormularioMusico } from './FormularioMusico'

export function PrimeiroAcesso() {
  const { t } = usePreferencias()
  const { usuario, atualiza } = useSessao()
  if (!usuario) return null
  if (usuario.pronto) return <Navigate to={volta()} replace />

  const gestor = usuario.tipoUsuario === 'GESTOR'
  const textos = gestor ? t.perfil.comecoGestor : t.perfil.comecoMusico
  const trocaTipo = async () => {
    await tenta(api('PUT', `/usuarios/${usuario.id}/tipo`, { tipoUsuario: gestor ? 'MUSICO' : 'GESTOR' }).then(atualiza))
  }

  return (
    <PaginaConta key={usuario.tipoUsuario} titulo={textos.titulo} texto={textos.texto}>
      <Convites />
      {gestor ? (
        <FormularioBanda botao={textos.botao} aoSalvar={atualiza} />
      ) : (
        <FormularioMusico botao={textos.botao} aoSalvar={atualiza} />
      )}
      <button className="justify-self-center py-1 font-semibold underline" onClick={trocaTipo}>
        {textos.trocar}
      </button>
    </PaginaConta>
  )
}
