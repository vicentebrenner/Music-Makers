import { useEffect, useState } from 'react'
import { Navigate } from 'react-router'
import { api, tenta, type TipoConta } from '../api/cliente'
import { TrocarFoto } from '../componentes/TrocarFoto'
import { useSessao } from '../conta/contexto'
import { tipoEscolhido, veioDeConvite, volta } from '../conta/volta'
import { PaginaConta } from '../conta/PaginaConta'
import { QuemE } from '../conta/QuemE'
import { usePassos } from '../conta/usePassos'
import { Convites } from '../painel/Convites'
import { usePreferencias } from '../preferencias/contexto'
import { FormularioBanda } from './FormularioBanda'
import { FormularioMusico } from './FormularioMusico'

export function PrimeiroAcesso() {
  const { t } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const passos = usePassos(4)
  // Quem se cadastrou pelo formulário já respondeu
  const [respondeu, setRespondeu] = useState(Boolean(usuario?.senhaPropria || tipoEscolhido()))
  const tipo = usuario?.tipoUsuario
  const id = usuario?.id

  const trocaTipo = (novo: TipoConta) => tenta(api('PUT', `/usuarios/${id}/tipo`, { tipoUsuario: novo }).then(atualiza))
  useEffect(() => {
    const novo = tipoEscolhido()
    if (id && novo && novo !== tipo) void trocaTipo(novo)
  // Só ao abrir: depois quem manda é o que a pessoa tocar
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (!usuario) return null
  if (usuario.pronto || veioDeConvite()) return <Navigate to={volta()} replace />

  const canto = <button className="min-h-11 px-2 font-semibold" onClick={() => void sai()}>{t.painel.sair}</button>
  if (!respondeu) {
    return (
      <PaginaConta aberta titulo={t.conta.comoUsar} canto={canto}>
        <QuemE
          aoEscolher={async (novo) => {
            if (novo !== tipo) await trocaTipo(novo)
            setRespondeu(true)
          }}
        />
      </PaginaConta>
    )
  }

  const gestor = tipo === 'GESTOR'
  const textos = gestor ? t.perfil.comecoGestor : t.perfil.comecoMusico
  const Perguntas = gestor ? FormularioBanda : FormularioMusico
  return (
    <PaginaConta key={tipo} titulo={textos.perguntas[passos.atual]} texto={textos.textos[passos.atual]} passos={passos} canto={canto}>
      {passos.atual === 0 && <Convites />}
      <Perguntas passos={passos} botao={textos.botao} aoSalvar={atualiza}>
        <div className="grid justify-items-center gap-3 py-2 text-center">
          <TrocarFoto foto={usuario.foto} caminho="/fotos/minha" aoMudar={atualiza} className="size-32" />
          <p className="text-[15px] text-suave">{usuario.foto ? t.foto.trocar : t.foto.colocar}</p>
        </div>
      </Perguntas>
    </PaginaConta>
  )
}
