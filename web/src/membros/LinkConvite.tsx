import { useState } from 'react'
import { api } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Formulario } from '../componentes/Formulario'
import { useCompartilha } from '../componentes/useCompartilha'
import { usePreferencias } from '../preferencias/contexto'

type Link = { token: string | null; expiraEm: string | null }

export function LinkConvite({ bandaId, nome }: { bandaId: number; nome: string }) {
  const { t } = usePreferencias()
  const caminho = `/convites/link/${bandaId}`
  const { dados } = useBusca<Link>(caminho)
  if (!dados) return null
  if (dados.token && dados.expiraEm) return <Pronto caminho={caminho} nome={nome} token={dados.token} expiraEm={dados.expiraEm} />
  return (
    <Formulario
      botao={t.convite.criar}
      enviar={async () => {
        memoria.setQueryData([caminho], await api<Link>('POST', caminho))
      }}
    />
  )
}

function Pronto({ caminho, nome, token, expiraEm }: { caminho: string; nome: string; token: string; expiraEm: string }) {
  const { t, idioma } = usePreferencias()
  const [cancelando, setCancelando] = useState(false)
  const { itens, copiado } = useCompartilha({ titulo: `${nome} ${t.convite.chamou}`, caminho: `/c/${token}` })
  return (
    <>
      <p className="mb-3 truncate rounded-lg bg-aba px-4 py-3 select-all">{`${location.host}/c/${token}`}</p>
      <div className="flex flex-wrap gap-2 *:flex-auto">
        {itens.map(([rotulo, Icone, acao], i) => (
          <button key={rotulo} className={`${estiloLeve} min-h-12 ${i ? 'bg-aba' : 'bg-botao text-botao-tinta'}`} onClick={acao}>
            <Icone size={18} /> <span aria-live="polite">{copiado && i === itens.length - 1 ? copiado : rotulo}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3">
        <p className="text-[15px] text-suave">{t.convite.valeAte} {new Intl.DateTimeFormat(idioma, { day: 'numeric', month: 'long' }).format(new Date(expiraEm))}</p>
        <button className="min-h-11 text-[15px] font-semibold text-erro-tinta underline" onClick={() => setCancelando(true)}>{t.convite.cancelar}</button>
      </div>
      {cancelando && <Excluir nome={t.convite.cancelarTitulo} texto={t.convite.cancelarTexto} botao={t.convite.cancelar} caminho={caminho} aoFechar={() => setCancelando(false)} />}
    </>
  )
}
