import { Navigate } from 'react-router'
import { api, tenta, type TipoConta } from '../api/cliente'
import { Escolha } from '../componentes/Escolha'
import { TrocarFoto } from '../componentes/TrocarFoto'
import { useSessao } from '../conta/contexto'
import { veioDeConvite, volta } from '../conta/volta'
import { PaginaConta } from '../conta/PaginaConta'
import { Convites } from '../painel/Convites'
import { usePreferencias } from '../preferencias/contexto'
import { FormularioBanda } from './FormularioBanda'
import { FormularioMusico } from './FormularioMusico'

export function PrimeiroAcesso() {
  const { t } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  if (!usuario) return null
  if (usuario.pronto || veioDeConvite()) return <Navigate to={volta()} replace />

  const gestor = usuario.tipoUsuario === 'GESTOR'
  const textos = gestor ? t.perfil.comecoGestor : t.perfil.comecoMusico
  const trocaTipo = async (tipoUsuario: TipoConta) => {
    if (tipoUsuario !== usuario.tipoUsuario) await tenta(api('PUT', `/usuarios/${usuario.id}/tipo`, { tipoUsuario }).then(atualiza))
  }

  return (
    <PaginaConta
      key={usuario.tipoUsuario}
      passo={2}
      titulo={textos.titulo}
      canto={<button className="min-h-11 px-2 font-semibold text-suave" onClick={() => void sai()}>{t.painel.sair}</button>}
    >
      {/* Quem se cadastrou pelo formulário já respondeu */}
      {!usuario.senhaPropria && (
        <Escolha rotulo={t.conta.voceE} atual={gestor ? 'GESTOR' : 'MUSICO'} opcoes={[['GESTOR', t.conta.tipos.GESTOR], ['MUSICO', t.conta.tipos.MUSICO]]} aoEscolher={trocaTipo} />
      )}
      <Convites />
      <div>
        <p className="mb-2 font-semibold">{t.perfil.fotoOpcional}</p>
        <TrocarFoto foto={usuario.foto} caminho="/fotos/minha" aoMudar={atualiza} className="bg-aba" />
      </div>
      {gestor ? <FormularioBanda botao={textos.botao} aoSalvar={atualiza} /> : <FormularioMusico botao={textos.botao} aoSalvar={atualiza} />}
    </PaginaConta>
  )
}
