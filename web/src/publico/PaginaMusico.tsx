import { Gauge, Mail, MapPin, MessageCircle, Music2, Music4 } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { PerfilPublico } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Compartilhar } from '../componentes/Compartilhar'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { useSessao } from '../conta/contexto'
import { esqueceVolta, guardaVolta } from '../conta/volta'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Bloquear } from './Bloquear'
import { Denunciar, estiloDiscreto } from './Denunciar'
import { linkDoWhatsApp } from './linkContato'
import { Bloco, Blocos, Capa, estiloChamar, estiloNaCapa, Pagina } from './Pagina'
import { Videos } from './Videos'

export function PaginaMusico() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const vai = useNavigate()
  const username = encodeURIComponent(useParams().username!)
  const pagina = `/m/${username}`
  const busca = useBusca<PerfilPublico>(`/publico/musicos/${username}`)
  const p = busca.dados
  useEffect(esqueceVolta, [])
  const toca = p?.instrumentos.map((i) => noIdioma(i, instrumentos, idioma)) ?? []

  return (
    <Pagina busca={busca} semPagina={t.publico.semMusico} rascunho={p && !p.publico}>
      {p && (
        <>
          <title>{`${p.nome} | Music Makers`}</title>
          <Capa nome={p.nome} foto={p.foto} estilo={p.estilos} linha={toca.join(', ')} canto={p.publico && <Compartilhar className={estiloNaCapa} titulo={p.nome} caminho={pagina} />}>
            {p.whatsapp && <a className={estiloChamar} href={linkDoWhatsApp(p.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={20} /> {t.publico.contato}</a>}
            {p.email && <a className={p.whatsapp ? estiloNaCapa : estiloChamar} href={`mailto:${p.email}`}><Mail size={20} /> {p.whatsapp ? t.publico.mandarEmail : t.publico.contato}</a>}
            {p.temContato && usuario === null && <Link className={estiloChamar} to="/entrar" onClick={() => guardaVolta(pagina)}><MessageCircle size={20} /> {t.publico.contato}</Link>}
          </Capa>
          <Blocos>
            {p.biografia && <Bloco titulo={t.publico.sobre} cor={3}><p className="max-w-[65ch] text-wrap break-words whitespace-pre-line">{p.biografia}</p></Bloco>}
            {p.bandas.length > 0 && (
              <Bloco titulo={p.bandas.length > 1 ? t.publico.membroDasBandas : t.publico.membroDaBanda} cor={2}>
                <ul className="grid grid-cols-1 gap-2">
                  {p.bandas.map((b) => (
                    <li key={b.endereco}>
                      <Link className="flex items-center gap-4 rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/20" to={`/b/${b.endereco}`}>
                        <Foto foto={b.foto} className="size-16" />
                        <span className="min-w-0">
                          <b className="block text-xl tracking-tight break-words">{b.nome}</b>
                          {b.funcao && <span className="block break-words opacity-80">{b.funcao}</span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Bloco>
            )}
            <div className="!basis-full">
              <Bloco titulo={t.publico.informacoes} cor={1}>
                <Informacoes
                  itens={[
                    [Music4, t.publico.instrumentos, toca.length > 0 && <span className="mt-1 flex flex-wrap gap-1.5">{toca.map((i) => <span key={i} className="rounded-lg bg-fundo px-3 py-1 text-[15px] text-tinta">{i}</span>)}</span>],
                    [Gauge, t.perfil.nivel, p.nivel && noIdioma(p.nivel, niveis, idioma)],
                    [Music2, t.perfil.estilo, p.estilos],
                    [MapPin, t.perfil.cidade, lugar(p)],
                  ]}
                />
              </Bloco>
            </div>
            {p.videos.length > 0 && <div className="!basis-full"><Bloco titulo={t.publico.videos} cor={1}><Videos links={p.videos} /></Bloco></div>}
          </Blocos>
          {p.publico && usuario?.username !== p.username && (
            <Denunciar tipo="MUSICO" alvo={p.username!}>
              <Bloquear origem="MUSICO" alvo={p.username!} nome={p.nome} className={estiloDiscreto} pagina={pagina} depois={() => void vai('/painel')} />
            </Denunciar>
          )}
        </>
      )}
    </Pagina>
  )
}
