import { MessageSquareText } from 'lucide-react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { Estrelas } from '../feedback/Estrelas'
import { quando } from './comum'
import { numero } from './numero'
import { Quadro } from './Quadro'

type Recebidos = {
  // Vazia enquanto ninguém respondeu
  media: number | null
  total: number
  itens: { id: number; nota: number; texto: string | null; nome: string; email: string; bandas: string | null; criadoEm: string }[]
}

export function Feedbacks() {
  const { dados, falhou, recarrega } = useBusca<Recebidos>('/feedbacks')
  return (
    <>
      <Titulo texto="Feedbacks" descricao="O que as pessoas acham do app, do mais novo para o mais antigo. Mostra os últimos 100." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!dados && !falhou && <Carregando className="" />}
      {dados?.total === 0 && <Vazio Icone={MessageSquareText} texto="Nenhum feedback ainda." />}
      {dados && dados.total > 0 && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3">
            <Quadro nome="Nota média" valor={dados.media!.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} explica="De 1 a 5, com todos os feedbacks recebidos." />
            <Quadro nome="Recebidos" valor={numero(dados.total)} explica="Cada pessoa pode enviar até 2 em 24 horas." />
          </div>
          <ul className="rounded-xl bg-aba px-4 sm:px-5">
            {dados.itens.map((f) => (
              <li key={f.id} className="border-t-2 border-fundo py-4 first:border-0">
                <Estrelas nota={f.nota} rotulo={`${f.nota} de 5`} />
                {f.texto && <p className="mt-2 text-wrap break-words whitespace-pre-line">{f.texto}</p>}
                <p className="mt-2 text-[15px] break-words text-suave"><b className="text-tinta">{f.nome}</b>{f.bandas && `, ${f.bandas}`} · {quando(f.criadoEm)}</p>
                <a className="inline-flex min-h-11 items-center text-[15px] font-semibold break-all underline" href={`mailto:${f.email}`}>{f.email}</a>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
