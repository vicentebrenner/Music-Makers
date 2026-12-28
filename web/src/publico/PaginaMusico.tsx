import { Mail, MessageCircle } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import type { PerfilPublico } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { estiloLeve } from '../componentes/estilos'
import { Compartilhar } from '../componentes/Compartilhar'
import { useSessao } from '../conta/contexto'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Bloquear } from './Bloquear'
import { Denunciar, estiloDiscreto } from './Denunciar'
import { linkDoWhatsApp } from './linkContato'
import { Bloco, Blocos, Capa, estiloChamar, Pagina } from './Pagina'
import { Videos } from './Videos'

export function PaginaMusico() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const vai = useNavigate()
  const username = encodeURIComponent(useParams().username!)
  const busca = useBusca<PerfilPublico>(`/publico/musicos/${username}`)
  const p = busca.dados
  return (
    <Pagina busca={busca} semPagina={t.publico.semMusico} rascunho={p && !p.publico}>
      {p && (
        <>
          <title>{`${p.nome} | Music Makers`}</title>
          <Capa
            nome={p.nome}
            foto={p.foto}
            linhas={[p.instrumentos.map((i) => noIdioma(i, instrumentos, idioma)).join(', '), [p.nivel && noIdioma(p.nivel, niveis, idioma), p.estilos, lugar(p)].filter(Boolean).join(' · ')]}
          >
            {p.whatsapp && <a className={estiloChamar} href={linkDoWhatsApp(p.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle size={20} /> {t.publico.chamarWhatsapp}</a>}
            {p.email && <a className={p.whatsapp ? estiloLeve + ' min-h-12 bg-black/10 dark:bg-white/15' : estiloChamar} href={`mailto:${p.email}`}><Mail size={20} /> {t.publico.mandarEmail}</a>}
            {p.publico && <Compartilhar className="bg-black/10 dark:bg-white/15" titulo={p.nome} caminho={`/m/${username}`} />}
            {(usuario === null || usuario?.demonstracao) && <p className="w-full pt-2 text-[15px] text-wrap">{t.publico.contatoComConta}</p>}
          </Capa>
          <Blocos>
            {p.videos.length > 0 && <div className="!basis-full"><Bloco titulo={t.publico.videos} cor={1}><Videos links={p.videos} /></Bloco></div>}
            {p.biografia && <Bloco titulo={t.publico.sobre} cor={3}><p className="max-w-[65ch] text-wrap break-words whitespace-pre-line">{p.biografia}</p></Bloco>}
            {p.bandas.length > 0 && (
              <Bloco titulo={t.publico.tocaEm} cor={2}>
                <ul className="flex flex-wrap gap-x-6 gap-y-1">
                  {p.bandas.map((b) => <li key={b.endereco}><Link className="inline-block min-h-11 content-center text-xl font-bold underline" to={`/b/${b.endereco}`}>{b.nome}</Link></li>)}
                </ul>
              </Bloco>
            )}
          </Blocos>
          {p.publico && usuario?.username !== p.username && (
            <Denunciar tipo="MUSICO" alvo={p.username!}>
              <Bloquear origem="MUSICO" alvo={p.username!} nome={p.nome} className={estiloDiscreto} depois={() => void vai('/painel')} />
            </Denunciar>
          )}
        </>
      )}
    </Pagina>
  )
}
