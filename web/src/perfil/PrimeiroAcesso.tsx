import { Link, Navigate } from 'react-router'
import { api, tenta, type TipoConta } from '../api/cliente'
import { Escolha } from '../componentes/Escolha'
import { useSessao } from '../conta/contexto'
import { veioDeConvite, volta } from '../conta/volta'
import { PaginaConta } from '../conta/PaginaConta'
import { Convites } from '../painel/Convites'
import { usePreferencias } from '../preferencias/contexto'
import { FormularioBanda } from './FormularioBanda'
import { FormularioMusico } from './FormularioMusico'

export function PrimeiroAcesso() {
  const { t } = usePreferencias()
  const { usuario, atualiza } = useSessao()
  if (!usuario) return null
  if (usuario.pronto || veioDeConvite()) return <Navigate to={volta()} replace />

  const gestor = usuario.tipoUsuario === 'GESTOR'
  const textos = gestor ? t.perfil.comecoGestor : t.perfil.comecoMusico
  const trocaTipo = async (tipoUsuario: TipoConta) => {
    if (tipoUsuario !== usuario.tipoUsuario) await tenta(api('PUT', `/usuarios/${usuario.id}/tipo`, { tipoUsuario }).then(atualiza))
  }

  return (
    <PaginaConta key={usuario.tipoUsuario} passo={2} titulo={textos.titulo} texto={textos.texto}>
      <Escolha
        rotulo={t.conta.voceE}
        atual={gestor ? 'GESTOR' : 'MUSICO'}
        opcoes={[['GESTOR', t.inicio.gestor], ['MUSICO', t.inicio.musico]]}
        aoEscolher={trocaTipo}
      />
      <Convites />
      {gestor ? (
        <FormularioBanda botao={textos.botao} aoSalvar={atualiza} />
      ) : (
        <FormularioMusico botao={textos.botao} aoSalvar={atualiza} />
      )}
      <Link className="justify-self-center py-1 text-[15px] text-suave underline" to="/configuracoes">{t.perfil.sairOuExcluir}</Link>
    </PaginaConta>
  )
}
