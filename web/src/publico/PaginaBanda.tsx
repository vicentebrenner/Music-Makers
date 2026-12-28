import { ChevronRight, Send } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { diaPorExtenso, hora } from '../agenda/datas'
import type { BandaPublica } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Compartilhar } from '../componentes/Compartilhar'
import { Inicial } from '../componentes/Inicial'
import { lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Bloquear } from './Bloquear'
import { Denunciar, estiloDiscreto } from './Denunciar'
import { linkDoContato } from './linkContato'
import { Bloco, Blocos, Capa, estiloChamar, Pagina } from './Pagina'
import { Videos } from './Videos'

export function PaginaBanda() {
  const { t, idioma } = usePreferencias()
  const vai = useNavigate()
  const endereco = encodeURIComponent(useParams().endereco!)
  const busca = useBusca<BandaPublica>(`/publico/bandas/${endereco}`)
  const b = busca.dados
  const chamar = b?.contato && linkDoContato(b.contato)
  return (
    <Pagina busca={busca} semPagina={t.publico.semBanda} rascunho={b && !b.publica}>
      {b && (
        <>
          <title>{`${b.nome} | Music Makers`}</title>
          <Capa nome={b.nome} foto={b.foto} linhas={[[b.generoMusical, lugar(b)].filter(Boolean).join(' · ')]}>
            {chamar && <a className={estiloChamar} href={chamar} target="_blank" rel="noreferrer"><Send size={20} /> {t.publico.chamar}</a>}
            {b.publica && <Compartilhar className="bg-black/10 dark:bg-white/15" titulo={b.nome} caminho={`/b/${endereco}`} />}
          </Capa>
          <Blocos>
            {b.shows.length > 0 && (
              <Bloco titulo={t.publico.shows} cor={2}>
                <ul className="grid grid-cols-1 gap-5">
                  {b.shows.map((s) => (
                    <li key={s.inicio}>
                      <p className="opacity-80">{diaPorExtenso(s.inicio, idioma)}, {hora(s.inicio, idioma)}</p>
                      <b className="block text-xl tracking-tight break-words">{s.titulo ?? t.agenda.tipos.SHOW}</b>
                      {s.local && <p className="break-words">{s.local}</p>}
                    </li>
                  ))}
                </ul>
              </Bloco>
            )}
            <Bloco titulo={t.publico.integrantes} cor={1}>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {b.integrantes.map((i, n) => (
                  <li key={n} className="flex min-w-0 items-center gap-3">
                    <Inicial nome={i.nome} foto={i.foto} />
                    <div className="min-w-0">
                    <b className="block truncate text-xl tracking-tight">{i.username ? <Link className="underline" to={`/m/${i.username}`}>{i.nome}</Link> : i.nome}</b>
                    {i.funcao && <span className="block truncate opacity-80">{i.funcao}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </Bloco>
            {b.descricao && <Bloco titulo={t.publico.sobre} cor={3}><p className="text-wrap break-words whitespace-pre-line">{b.descricao}</p></Bloco>}
            {b.vagas.length > 0 && (
              <Bloco titulo={t.publico.vagas} cor={1}>
                <ul>
                  {b.vagas.map((v) => (
                    <li key={v.id}><Link className="flex min-h-12 items-center justify-between gap-3 font-bold hover:underline" to={`/v/${v.id}`}>{v.titulo} <ChevronRight size={20} className="shrink-0" /></Link></li>
                  ))}
                </ul>
              </Bloco>
            )}
            {b.contato && <Bloco titulo={t.publico.contatoShows} cor={3}><p className="text-xl font-bold break-words">{b.contato}</p></Bloco>}
            {b.videos.length > 0 && <div className="!basis-full"><Bloco titulo={t.publico.videos} cor={1}><Videos links={b.videos} /></Bloco></div>}
          </Blocos>
          {b.publica && (
            <Denunciar tipo="BANDA" alvo={endereco}>
              <Bloquear origem="BANDA" alvo={endereco} nome={b.nome} className={estiloDiscreto} depois={() => void vai('/painel')} />
            </Denunciar>
          )}
        </>
      )}
    </Pagina>
  )
}
