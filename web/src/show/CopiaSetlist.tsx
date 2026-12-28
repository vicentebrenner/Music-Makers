import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { agora, chave, diaPorExtenso, nomeDoEvento, somaDias } from '../agenda/datas'
import { api, type Agenda, type DadosSetlist, type Musica } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { Carregando } from '../componentes/Carregando'
import { DiaMes } from '../componentes/DiaMes'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'

type Props = { eventoId: number; bandaId: number; aoCopiar: (musicas: Musica[]) => void; aoFechar: () => void }

// O servidor aceita até um ano por vez: dez meses para trás e dois para a frente
export function CopiaSetlist({ eventoId, bandaId, aoCopiar, aoFechar }: Props) {
  const { t, idioma } = usePreferencias()
  const [hoje] = useState(() => new Date(agora()))
  const [erro, setErro] = useState('')
  const { dados, falhou } = useBusca<Agenda>(`/eventos/banda/${bandaId}?de=${chave(somaDias(hoje, -300))}&ate=${chave(somaDias(hoje, 60))}`)
  const outros = dados?.eventos.filter((e) => e.id !== eventoId && e.musicas > 0).reverse()
  const copia = (id: number) => {
    setErro('')
    api<DadosSetlist>('GET', `/eventos/${id}/setlist`).then(({ musicas }) => aoCopiar(musicas), () => setErro(t.formulario.semConexao))
  }
  return (
    <Janela titulo={t.show.copiar} aoFechar={aoFechar}>
      <Erro texto={falhou ? t.formulario.semConexao : erro} />
      {!dados && !falhou && <Carregando quantos={2} className="" />}
      {outros?.length === 0 && <p className="text-wrap text-suave">{t.show.semOutros}</p>}
      <ul className="grid grid-cols-1 gap-2">
        {outros?.map((e) => (
          <li key={e.id}>
            <button className="flex w-full items-center gap-4 rounded-3xl bg-aba p-3 text-left" onClick={() => copia(e.id)}>
              <DiaMes data={e.inicio} className="bg-fundo" />
              <span className="min-w-0 flex-1">
                <b className="block break-words">{nomeDoEvento(e, t)}</b>
                <span className="block text-[15px] text-suave">{diaPorExtenso(e.inicio, idioma)} · {e.musicas} {e.musicas === 1 ? t.show.musica : t.show.musicas}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 opacity-60" />
            </button>
          </li>
        ))}
      </ul>
    </Janela>
  )
}
