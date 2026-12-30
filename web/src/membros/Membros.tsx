import { Pencil, Trash2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Convite, Integrante, Modulo } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Menu, type AcaoDoItem } from '../componentes/Acoes'
import { Carregando } from '../componentes/Carregando'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Foto } from '../componentes/Foto'
import { funcaoNoIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Cargo } from './Cargo'
import { Convidar } from './Convidar'
import { Editar } from './Editar'


const mostra = (li: HTMLLIElement | null) => void li?.scrollIntoView({ block: 'center' })

export function Membros() {
  const { t, idioma } = usePreferencias()
  const { banda, pode } = useBanda()
  const id = banda?.banda.id
  const { dados, falhou, recarrega } = useBusca<Integrante[]>(id ? `/bandas/${id}/membros` : null)
  const { dados: convites } = useBusca<Convite[]>(id && pode('membros') ? `/convites/enviados/${id}` : null)
  const [editando, setEditando] = useState<Integrante>()
  const [removendo, setRemovendo] = useState<Integrante>()
  const [convidando, setConvidando] = useState(false)
  const [cancelando, setCancelando] = useState<Convite>()
  // Quem o aviso apontou
  const destaque = Number(useSearchParams()[0].get('pessoa')) || undefined

  // Quem não manda na lista não recebe os acessos dos outros
  const acessos = (m: Integrante) => {
    if (m.gestor) return t.membros.veTudo
    if (!m.permissoes) return false
    const liberados = (Object.keys(t.membros.modulos) as Modulo[]).filter((modulo) => m.permissoes?.[modulo]).map((modulo) => t.membros.modulos[modulo])
    return liberados.length > 0 ? `${t.membros.ve}: ${liberados.join(', ')}` : t.membros.soAgenda
  }

  return (
    <section className="mt-10 min-w-0">
      <div className="mb-4 flex min-h-12 flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl">{t.membros.titulo}{dados && <span className="text-suave"> {dados.length}</span>}</h2>
        {banda?.gestor && <button className={estiloBotao} onClick={() => setConvidando(true)}><UserPlus size={20} /> {t.membros.convidar}</button>}
      </div>
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando className="" />}
      {dados && (
        <ul className="rounded-xl bg-aba">
          {dados.map((m) => (
            <li key={m.id} ref={m.usuarioId === destaque ? mostra : undefined} className={`surge flex items-center gap-4 border-t border-linha px-4 py-3 first:border-0 sm:px-5 ${m.usuarioId === destaque ? 'rounded-xl ring-3 ring-marca' : ''}`}>
              <Foto foto={m.foto} className="size-12 max-[359px]:hidden" />
              <div className="min-w-0 flex-1">
                <h3 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-lg !leading-snug !tracking-normal"><span className="min-w-0 break-words">{m.nome}{m.eu && <span className="text-suave"> ({t.membros.voce})</span>}</span> <Cargo membro={m} /></h3>
                <p className="break-words text-suave">{m.funcao ? funcaoNoIdioma(m.funcao, idioma) : t.membros.semFuncao}</p>
                <p className="text-[15px] text-suave lg:hidden">{acessos(m)}</p>
              </div>
              <p className="w-2/5 text-suave max-lg:hidden">{acessos(m)}</p>
              {banda?.gestor && (
                <Menu
                  alvo={m.nome}
                  className=""
                  itens={[
                    [t.membros.editar, Pencil, () => setEditando(m)],
                    ...(m.gestor ? [] : [[t.membros.remover, Trash2, () => setRemovendo(m)] as AcaoDoItem]),
                  ]}
                />
              )}
            </li>
          ))}
          {convites?.filter((c) => c.status === 'PENDENTE').map((c) => (
            <li key={`c${c.id}`} className="surge flex items-center gap-4 border-t border-linha px-4 py-3 sm:px-5">
              <Foto className="size-12 opacity-50 max-[359px]:hidden" />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg !leading-snug !tracking-normal break-words">{c.usuarioConvidado.nome}</h3>
                <p className="text-suave">{t.membros.esperando}</p>
              </div>
              {banda?.gestor && <button className={`${estiloLeve} bg-fundo`} onClick={() => setCancelando(c)}>{t.config.cancelar}</button>}
            </li>
          ))}
        </ul>
      )}
      {editando && <Editar membro={editando} aoFechar={() => setEditando(undefined)} />}
      {convidando && banda && <Convidar banda={banda.banda} aoFechar={() => setConvidando(false)} />}
      {removendo && (
        <Excluir nome={t.membros.remover} texto={`${removendo.nome} ${t.membros.removerTexto}`} botao={t.membros.remover} caminho={`/bandas/membros/${removendo.id}`} aoFechar={() => setRemovendo(undefined)} />
      )}
      {cancelando && (
        <Excluir
          nome={t.membros.cancelar}
          texto={`${cancelando.usuarioConvidado.nome} ${t.membros.cancelarTexto}`}
          botao={t.membros.cancelarBotao}
          caminho={`/convites/${cancelando.id}`}
          aoFechar={() => setCancelando(undefined)}
        />
      )}
    </section>
  )
}
