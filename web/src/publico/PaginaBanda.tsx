import { ChevronRight, MapPin, Music2, Send } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { hora } from '../agenda/datas'
import type { BandaPublica } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Compartilhar } from '../componentes/Compartilhar'
import { DiaMes } from '../componentes/DiaMes'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { esqueceVolta } from '../conta/volta'
import { funcaoNoIdioma, lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { useCor } from '../preferencias/useCor'
import { Bloquear } from './Bloquear'
import { Denunciar, estiloDiscreto } from './Denunciar'
import { linkDoContato } from './linkContato'
import { Bloco, Blocos, Capa, estiloChamar, estiloNaCapa, Pagina } from './Pagina'
import { Videos } from './Videos'

// O quadradinho ao lado já mostra o dia e o mês
const diaDaSemana = (inicio: string, idioma: string) => {
  const dia = new Intl.DateTimeFormat(idioma, { weekday: 'long' }).format(new Date(inicio))
  return dia[0].toUpperCase() + dia.slice(1)
}

export function PaginaBanda() {
  const { t, idioma } = usePreferencias()
  const vai = useNavigate()
  const endereco = encodeURIComponent(useParams().endereco!)
  const busca = useBusca<BandaPublica>(`/publico/bandas/${endereco}`)
  const pagina = `/b/${endereco}`
  const b = busca.dados
  useEffect(esqueceVolta, [])
  useCor(b?.cor)
  const chamar = b?.contato && linkDoContato(b.contato)
  return (
    <Pagina busca={busca} semPagina={t.publico.semBanda} rascunho={b && !b.publica}>
      {b && (
        <>
          <title>{`${b.nome} | Music Makers`}</title>
          <Capa nome={b.nome} foto={b.foto} estilo={b.generoMusical} canto={b.publica && <Compartilhar className={estiloNaCapa} titulo={b.nome} caminho={pagina} />}>
            <div className="basis-full"><Informacoes className="sm:grid-cols-[auto_1fr] sm:gap-x-10" itens={[[Music2, t.perfil.estilo, b.generoMusical], [MapPin, t.publico.local, lugar(b)]]} /></div>
            {chamar && <a className={estiloChamar} href={chamar} target="_blank" rel="noreferrer"><Send size={20} /> {t.publico.chamar}</a>}
            {b.contato && <b className="text-xl break-all">{b.contato}</b>}
          </Capa>
          <Blocos>
            {b.descricao && <div className="!basis-full"><Bloco titulo={t.publico.sobre}><p className="max-w-[75ch] text-wrap break-words whitespace-pre-line">{b.descricao}</p></Bloco></div>}
            {b.shows.length > 0 && (
              <Bloco titulo={t.publico.shows}>
                <ul className="grid grid-cols-1 gap-5">
                  {b.shows.map((s) => (
                    <li key={s.inicio} className="flex items-center gap-4">
                      <DiaMes data={s.inicio} />
                      <div className="min-w-0">
                        <b className="block text-xl tracking-tight break-words">{s.titulo ?? t.agenda.tipos.SHOW}</b>
                        {s.local && <p className="break-words">{s.local}</p>}
                        <p className="text-[15px] opacity-80">{diaDaSemana(s.inicio, idioma)}, {hora(s.inicio, idioma)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Bloco>
            )}
            <Bloco titulo={t.publico.integrantes}>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {b.integrantes.map((i, n) => (
                  <li key={n} className="flex min-w-0 items-center gap-3">
                    <Foto foto={i.foto} />
                    <div className="min-w-0">
                    <b className="block truncate text-xl tracking-tight">{i.username ? <Link className="underline" to={`/m/${i.username}`}>{i.nome}</Link> : i.nome}</b>
                    {i.funcao && <span className="block truncate opacity-80">{funcaoNoIdioma(i.funcao, idioma)}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </Bloco>
            {b.vagas.length > 0 && (
              <Bloco titulo={t.publico.vagas}>
                <ul>
                  {b.vagas.map((v) => (
                    <li key={v.id}><Link className="flex min-h-12 items-center justify-between gap-3 font-bold hover:underline" to={`/v/${v.id}`}>{v.titulo} <ChevronRight size={20} className="shrink-0" /></Link></li>
                  ))}
                </ul>
              </Bloco>
            )}
            {b.videos.length > 0 && <div className="!basis-full"><Bloco titulo={t.publico.videos}><Videos links={b.videos} /></Bloco></div>}
          </Blocos>
          {b.publica && (
            <Denunciar tipo="BANDA" alvo={endereco}>
              <Bloquear origem="BANDA" alvo={endereco} nome={b.nome} className={estiloDiscreto} pagina={pagina} depois={() => void vai('/painel')} />
            </Denunciar>
          )}
        </>
      )}
    </Pagina>
  )
}
