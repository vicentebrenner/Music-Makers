import { ArrowLeft, Megaphone, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Carregando } from '../componentes/Carregando'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Vazio } from '../componentes/Vazio'
import { usePreferencias } from '../preferencias/contexto'
import { Candidatos } from './Candidatos'
import { DetalheVaga } from './Detalhe'
import { FormularioVaga } from './FormularioVaga'

export function PaginaVaga() {
  const { t } = usePreferencias()
  const vai = useNavigate()
  const { bandas } = useBanda()
  const id = Number(useParams().id)
  const { dados: vaga, falhou, sumiu, recarrega } = useBusca<Vaga>(`/publico/vagas/${id}`)
  const [editando, setEditando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const gestor = vaga && bandas.find((b) => b.banda.id === vaga.banda.id)?.gestor

  return (
    <>
      <Link to="/vagas" className="mb-4 inline-flex min-h-11 items-center gap-2 font-bold"><ArrowLeft size={20} /> {t.vagas.titulo}</Link>
      {sumiu ? <Vazio Icone={Megaphone} texto={t.vagas.sumiu} /> : falhou && <Falha tentar={recarrega} />}
      {!vaga && !falhou && <Carregando quantos={1} className="" />}
      {vaga && (
        <DetalheVaga vaga={vaga}>
          {gestor && (
            <>
              <button className="inline-flex min-h-12 items-center gap-2 rounded-full bg-fundo px-5 font-bold" onClick={() => setEditando(true)}><Pencil size={18} /> {t.agenda.editar}</button>
              <button className="inline-flex min-h-12 items-center gap-2 rounded-full bg-fundo px-5 font-bold" onClick={() => setExcluindo(true)}><Trash2 size={18} /> {t.agenda.excluir}</button>
            </>
          )}
        </DetalheVaga>
      )}
      {vaga && gestor && <Candidatos vaga={vaga} />}
      {vaga && editando && <FormularioVaga banda={{ ...vaga.banda, cidade: '', estado: '' }} vaga={vaga} aoFechar={() => setEditando(false)} />}
      {vaga && excluindo && (
        <Excluir nome={t.vagas.excluir} texto={t.vagas.excluirTexto} caminho={`/vagas/${id}`} aoFechar={() => setExcluindo(false)} depois={() => void vai('/vagas', { replace: true })} />
      )}
    </>
  )
}
