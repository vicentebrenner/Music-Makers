import { Link2 } from 'lucide-react'
import { useState } from 'react'
import { api } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Compartilhar, estiloPequeno } from '../componentes/Compartilhar'
import { estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Formulario } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'

type Link = { token: string | null; expiraEm: string | null }

export function LinkConvite({ bandaId, nome }: { bandaId: number; nome: string }) {
  const { t, idioma } = usePreferencias()
  const caminho = `/convites/link/${bandaId}`
  const { dados } = useBusca<Link>(caminho)
  const [desligando, setDesligando] = useState(false)
  const token = dados?.token

  return (
    <section className="mb-6 rounded-[28px] bg-aba p-5">
      <h3 className="flex items-center gap-2 text-xl font-bold"><Link2 size={20} /> {t.convite.link}</h3>
      <p className="mt-1 mb-4 text-[15px] text-wrap text-suave">{t.convite.linkTexto}</p>
      {token && dados.expiraEm ? (
        <>
          <p className="mb-3 truncate rounded-2xl bg-fundo px-4 py-3 select-all">{`${location.host}/c/${token}`}</p>
          <div className="flex flex-wrap gap-2">
            <Compartilhar className={`${estiloPequeno} bg-botao text-botao-tinta`} titulo={`${nome} ${t.convite.chamou}`} caminho={`/c/${token}`} />
            <button className={`${estiloLeve} min-h-12 bg-fundo`} onClick={() => setDesligando(true)}>{t.config.desligar}</button>
          </div>
          <p className="mt-3 text-[15px] text-suave">{t.convite.valeAte} {new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'long' }).format(new Date(dados.expiraEm))}</p>
        </>
      ) : (
        dados && (
          <Formulario
            botao={t.convite.criar}
            enviar={async () => {
              memoria.setQueryData([caminho], await api<Link>('POST', caminho))
            }}
          />
        )
      )}
      {desligando && <Excluir nome={t.convite.desligar} texto={t.convite.desligarTexto} botao={t.config.desligar} caminho={caminho} aoFechar={() => setDesligando(false)} />}
    </section>
  )
}
