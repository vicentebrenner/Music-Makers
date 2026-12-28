import { useState } from 'react'
import { api, tenta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { estiloLeve } from '../componentes/estilos'
import { Falha } from '../componentes/Falha'
import { Inicial } from '../componentes/Inicial'
import { usePreferencias } from '../preferencias/contexto'

type Bloqueado = { id: number; nome: string; foto: string | null; banda: boolean }

export function Bloqueados() {
  const { t } = usePreferencias()
  const { dados, falhou, recarrega } = useBusca<Bloqueado[]>('/bloqueios')
  const [ocupado, setOcupado] = useState(false)
  const desbloqueia = async (id: number) => {
    setOcupado(true)
    await tenta(api('DELETE', `/bloqueios/${id}`))
    await memoria.invalidateQueries()
    setOcupado(false)
  }
  return (
    <>
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!dados && !falhou && <Carregando quantos={1} className="" />}
      {dados?.length === 0 && <p className="rounded-3xl bg-aba p-5 text-wrap">{t.bloqueio.ninguem}</p>}
      <ul className="grid grid-cols-1 gap-1">
        {dados?.map(({ id, nome, foto, banda }) => (
          <li key={id} className="flex min-h-14 items-center gap-3">
            <Inicial nome={nome} foto={foto} className="size-11" />
            <span className="min-w-0 flex-1"><b className="block truncate">{nome}</b><span className="text-[15px] text-suave">{banda ? t.config.banda : t.conta.tipos.MUSICO[0]}</span></span>
            <button className={`${estiloLeve} bg-aba`} disabled={ocupado} aria-label={`${t.bloqueio.desbloquear} ${nome}`} onClick={() => void desbloqueia(id)}>{t.bloqueio.desbloquear}</button>
          </li>
        ))}
      </ul>
    </>
  )
}
