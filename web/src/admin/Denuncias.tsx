import { ExternalLink, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { pt } from '../preferencias/pt'
import { Acao, type Pedido } from './Acao'
import { botao, quando, TIPOS } from './comum'
import { bloqueia } from './pedidos'

type Denuncia = {
  id: number
  tipo: keyof typeof TIPOS
  alvoId: number
  nome: string | null
  caminho: string | null
  motivo: keyof typeof pt.denuncia.motivos
  detalhe: string | null
  quem: string | null
  criadaEm: string
}

export function Denuncias() {
  const { dados, falhou, recarrega } = useBusca<Denuncia[]>('/denuncias')
  const [pedido, setPedido] = useState<Pedido>()
  return (
    <>
      <Titulo texto="Denúncias" descricao="Abra, confira e decida. Quem foi denunciado não fica sabendo quem denunciou." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!dados && !falhou && <Carregando className="" />}
      {dados?.length === 0 && <Vazio Icone={ShieldCheck} texto="Nenhuma denúncia para ver." />}
      {dados && dados.length > 0 && (
        <ul className="rounded-[28px] bg-aba px-4 sm:px-5">
          {dados.map((d) => (
            <li key={d.id} className="border-t-2 border-fundo py-4 first:border-0">
              <p className="break-words"><b>{d.nome ?? 'Já foi excluído'}</b> <span className="text-suave">· {TIPOS[d.tipo]}</span></p>
              <p className="mt-1 font-semibold">{pt.denuncia.motivos[d.motivo]}</p>
              {d.detalhe && <p className="mt-1 text-wrap break-words whitespace-pre-line">{d.detalhe}</p>}
              <p className="mt-1 text-[15px] break-words text-suave">{quando(d.criadaEm)}, por {d.quem ?? 'alguém sem conta'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {d.caminho && <a className={botao} href={d.caminho} target="_blank" rel="noreferrer">Abrir <ExternalLink size={16} aria-hidden="true" /></a>}
                {d.nome && <button className={botao} onClick={() => setPedido(bloqueia({ tipo: d.tipo, id: d.alvoId, nome: d.nome!, bloqueada: false }))}>Tirar do ar</button>}
                <button
                  className={botao}
                  onClick={() => setPedido({ titulo: 'Arquivar denúncia?', texto: 'Ela sai da lista e a página continua no ar.', botao: 'Arquivar', metodo: 'DELETE', caminho: `/denuncias/${d.id}` })}
                >
                  Arquivar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pedido && <Acao {...pedido} aoFechar={() => setPedido(undefined)} />}
    </>
  )
}
