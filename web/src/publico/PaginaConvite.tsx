import { Mail } from 'lucide-react'
import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useBusca } from '../api/useBusca'
import { BotaoLink } from '../componentes/Botao'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { useSessao } from '../conta/contexto'
import { PaginaConta } from '../conta/PaginaConta'
import { esqueceVolta, guardaVolta } from '../conta/volta'
import { PeloLink, type ConviteAberto } from '../convite/PeloLink'
import { usePreferencias } from '../preferencias/contexto'
import { useCor } from '../preferencias/useCor'
import { Pagina } from './Pagina'

export function PaginaConvite() {
  const { t } = usePreferencias()
  const { usuario, sai } = useSessao()
  const vai = useNavigate()
  const token = useParams().token!
  const busca = useBusca<ConviteAberto>(`/publico/convites/${encodeURIComponent(token)}`)
  useEffect(esqueceVolta, [])
  useCor(busca.dados?.cor)

  const comConta = usuario && !usuario.demonstracao
  // Com a conta pronta, o convite abre por cima do painel. Conta nova entra na banda por aqui, sem precisar cadastrar outra
  if (comConta && usuario.pronto) return <Navigate to={`/painel?convite=${encodeURIComponent(token)}`} replace />

  // Quem ainda não tem conta passa pelo cadastro e volta para cá
  const segue = async (para: string) => {
    if (usuario) await sai()
    guardaVolta(`/c/${token}`)
    void vai(para)
  }

  if (busca.sumiu) {
    return (
      <PaginaConta Icone={Mail} titulo={t.convite.vencidoTitulo} texto={t.convite.vencidoTexto}>
        <BotaoLink className="justify-center" to="/">{t.naoEncontrada.voltar}</BotaoLink>
      </PaginaConta>
    )
  }
  return (
    <Pagina busca={busca}>
      {busca.dados && usuario !== undefined && (
        <section className="surge mx-auto mt-[4svh] max-w-xl rounded-secao bg-aba px-6 py-12">
          <title>{`${busca.dados.banda} | Music Makers`}</title>
          <PeloLink token={token} convite={busca.dados} aoEntrar={() => void vai('/painel')}>
            {!comConta && (
              <div className="flex flex-wrap justify-center gap-2">
                <p className="mb-2 basis-full text-suave">{t.convite.precisaConta}</p>
                <button className={estiloBotao} onClick={() => void segue('/cadastro')}>{t.criarConta}</button>
                <button className={`${estiloLeve} min-h-12 bg-fundo`} onClick={() => void segue('/entrar')}>{t.entrar}</button>
              </div>
            )}
          </PeloLink>
        </section>
      )}
    </Pagina>
  )
}
