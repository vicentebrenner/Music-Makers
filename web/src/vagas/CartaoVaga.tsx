import { CalendarClock, MapPin, Music2, Repeat, Wallet } from 'lucide-react'
import { createElement } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { Etiqueta } from '../componentes/Etiqueta'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { iconeDo } from '../perfil/icones'
import { instrumentos, lugar, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Motivos, SeloCombina } from './Combina'
import { prazoDa } from './prazo'

const cobre = 'after:absolute after:inset-0 after:rounded-xl'
const destaque = 'bg-(--t-selo) text-(--t-selo-tinta)'

export function CartaoVaga({ vaga, daBanda }: { vaga: Vaga; daBanda?: boolean }) {
  const { t, idioma } = usePreferencias()
  const [busca] = useSearchParams()
  const { banda, candidatura, candidatos, combina } = vaga
  return (
    <li className="surge relative flex flex-col gap-5 rounded-xl bg-aba p-5 transition-[filter] has-[a:hover]:brightness-95 dark:has-[a:hover]:brightness-125 sm:p-6">
      <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-2">
        <Foto foto={banda.foto} className="size-11" />
        <b className="min-w-0 flex-1 basis-24 break-words">{banda.nome}</b>
        {daBanda && <Etiqueta className={vaga.aberta ? destaque : 'bg-fundo'}>{vaga.status === 'ABERTA' && !vaga.aberta ? t.vagas.venceu : t.vagas.status[vaga.status]}</Etiqueta>}
        {candidatura ? <Etiqueta className={destaque}>{t.vagas.situacoes[candidatura.status]}</Etiqueta> : combina && <SeloCombina dados={combina} />}
      </div>
      <h2 className="flex items-start gap-2.5 text-2xl">
        {createElement(iconeDo(vaga.instrumento), { size: 24, className: 'mt-0.5 shrink-0', 'aria-label': noIdioma(vaga.instrumento, instrumentos, idioma) })}
        {/* O link cobre o cartão inteiro. A vaga dos outros abre por cima da lista */}
        <Link className={`min-w-0 break-words ${cobre}`} to={daBanda ? `/vagas/${vaga.id}` : `?${new URLSearchParams({ ...Object.fromEntries(busca), vaga: String(vaga.id) })}`}>{vaga.titulo}</Link>
      </h2>
      <Informacoes className="max-sm:!grid-cols-[repeat(auto-fill,minmax(min(100%,8.25rem),1fr))] sm:grid-cols-2" itens={[[Music2, t.perfil.estilo, banda.generoMusical], [MapPin, t.perfil.cidade, lugar(vaga)], [Wallet, t.vagas.pagamento, vaga.pagamento && t.vagas.pagamentos[vaga.pagamento]], [Repeat, t.vagas.ensaios, vaga.ensaios], [CalendarClock, t.vagas.prazo, prazoDa(vaga, idioma)]]} />
      {!candidatura && combina && <Motivos dados={combina} />}
      {daBanda && (
        <div className="mt-auto flex items-center gap-3 border-t-2 border-fundo pt-4">
          {candidatos?.length ? (
            <>
              <span className="flex shrink-0 -space-x-2.5">{candidatos.map((c, i) => <Foto key={i} foto={c.foto} className="size-9 ring-3 ring-aba" />)}</span>
              <b className="min-w-0 flex-1 text-[15px] text-wrap">{vaga.pendentes} {vaga.pendentes === 1 ? t.vagas.umEsperando : t.vagas.esperando}</b>
            </>
          ) : <span className="text-[15px] text-suave">{t.vagas.semEspera}</span>}
        </div>
      )}
    </li>
  )
}
