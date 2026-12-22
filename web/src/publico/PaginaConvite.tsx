import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { BotaoLink } from '../componentes/Botao'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Formulario } from '../componentes/Formulario'
import { Inicial } from '../componentes/Inicial'
import { useSessao } from '../conta/contexto'
import { esqueceVolta, guardaVolta } from '../conta/volta'
import { lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Pagina } from './Pagina'

type ConviteAberto = { banda: string; generoMusical: string | null; cidade: string | null; estado: string | null; foto: string | null; jaParticipa: boolean }

export function PaginaConvite() {
  const { t } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const vai = useNavigate()
  const token = encodeURIComponent(useParams().token!)
  const busca = useBusca<ConviteAberto>(`/publico/convites/${token}`)
  const c = busca.dados
  useEffect(esqueceVolta, [])

  const comConta = usuario && !usuario.demonstracao
  // Quem ainda não tem conta passa pelo cadastro e volta para cá
  const segue = async (para: string) => {
    if (usuario) await sai()
    guardaVolta(`/c/${token}`)
    void vai(para)
  }

  return (
    <Pagina busca={busca} semPagina={t.convite.vencido}>
      {c && usuario !== undefined && (
        <section className="surge mx-auto mt-[4svh] grid max-w-xl justify-items-center gap-5 rounded-secao bg-aba px-6 py-12 text-center">
          <title>{`${c.banda} | Music Makers`}</title>
          <Inicial nome={c.banda} foto={c.foto} className="size-28 text-5xl" />
          <div>
            <h1 className="text-[clamp(2.25rem,6vw,3.5rem)] break-words">{c.banda}</h1>
            <p className="mt-2 text-suave">{[c.generoMusical, lugar(c)].filter(Boolean).join(' · ')}</p>
          </div>
          <p className="text-apoio">{c.jaParticipa ? t.convite.jaParticipa : t.convite.chamouVoce}</p>
          {comConta && c.jaParticipa && <BotaoLink to="/painel">{t.inicio.abrirApp}</BotaoLink>}
          {comConta && !c.jaParticipa && (
            <Formulario
              botao={t.convite.entrar}
              enviar={async () => {
                const { bandaId } = await api<{ bandaId: number }>('POST', `/convites/link/${token}/entrar`)
                localStorage.setItem('banda', String(bandaId))
                await atualiza()
                void vai('/painel')
                void memoria.invalidateQueries()
              }}
            />
          )}
          {!comConta && (
            <div className="flex flex-wrap justify-center gap-2">
              <button className={estiloBotao} onClick={() => void segue('/cadastro')}>{t.convite.criarConta}</button>
              <button className={`${estiloLeve} min-h-12 bg-fundo`} onClick={() => void segue('/entrar')}>{t.vagas.jaTenho}</button>
            </div>
          )}
        </section>
      )}
    </Pagina>
  )
}
