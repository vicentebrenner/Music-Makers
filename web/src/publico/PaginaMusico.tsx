import { Link, useParams } from 'react-router'
import type { PerfilPublico } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Compartilhar } from '../componentes/Compartilhar'
import { useSessao } from '../conta/contexto'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Contato } from './Contato'
import { Bloco, Capa, Pagina } from './Pagina'
import { Videos } from './Videos'

export function PaginaMusico() {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const username = encodeURIComponent(useParams().username!)
  const busca = useBusca<PerfilPublico>(`/publico/musicos/${username}`)
  const p = busca.dados
  return (
    <Pagina busca={busca} rascunho={p && !p.publico}>
      {p && (
        <>
          <title>{`${p.nome} | Music Makers`}</title>
          <Capa
            nome={p.nome}
            linhas={[p.instrumentos.map((i) => noIdioma(i, instrumentos, idioma)).join(', '), [p.nivel && noIdioma(p.nivel, niveis, idioma), p.estilos, lugar(p)].filter(Boolean).join(' · ')]}
          >
            {p.publico && <Compartilhar className="bg-black/10 dark:bg-white/15" titulo={p.nome} caminho={`/m/${username}`} />}
          </Capa>
          <div className="mt-3 grid gap-3">
            {p.videos.length > 0 && <Bloco titulo={t.publico.videos} cor={1}><Videos links={p.videos} /></Bloco>}
            {p.biografia && <Bloco titulo={t.publico.sobre} cor={3}><p className="max-w-[65ch] text-wrap break-words whitespace-pre-line">{p.biografia}</p></Bloco>}
            {p.bandas.length > 0 && (
              <Bloco titulo={t.publico.tocaEm} cor={2}>
                <ul className="flex flex-wrap gap-x-6 gap-y-1">
                  {p.bandas.map((b) => <li key={b.endereco}><Link className="inline-block min-h-11 content-center text-xl font-bold underline" to={`/b/${b.endereco}`}>{b.nome}</Link></li>)}
                </ul>
              </Bloco>
            )}
            {(p.email || p.whatsapp) && <Bloco titulo={t.publico.contato} cor={1}><Contato {...p} /></Bloco>}
          </div>
          {(usuario === null || usuario?.demonstracao) && <p className="px-5 pt-6 text-[15px] text-suave">{t.publico.contatoComConta}</p>}
        </>
      )}
    </Pagina>
  )
}
