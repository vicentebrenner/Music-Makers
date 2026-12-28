import { Megaphone, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import type { Vaga } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Vazio } from '../componentes/Vazio'
import { Voltar } from '../componentes/Voltar'
import { usePreferencias } from '../preferencias/contexto'
import { Candidatos } from './Candidatos'
import { DenunciarVaga } from './DenunciarVaga'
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
      <div className="mb-4"><Voltar para="/vagas" nome={t.vagas.titulo} /></div>
      {sumiu ? <Vazio Icone={Megaphone} texto={t.vagas.sumiu} /> : falhou && <Falha tentar={recarrega} />}
      {!vaga && !falhou && <Carregando quantos={1} className="" />}
      {vaga && (
        <DetalheVaga vaga={vaga}>
          {gestor && (
            <>
              <BotaoIcone nome={t.agenda.editar} Icone={Pencil} className="!size-12 bg-fundo" aoClicar={() => setEditando(true)} />
              <BotaoIcone nome={t.agenda.excluir} Icone={Trash2} className="!size-12 bg-fundo" aoClicar={() => setExcluindo(true)} />
            </>
          )}
        </DetalheVaga>
      )}
      {vaga?.aberta && !gestor && <DenunciarVaga vaga={vaga} />}
      {vaga && gestor && <Candidatos vaga={vaga} />}
      {vaga && editando && <FormularioVaga banda={{ ...vaga.banda, cidade: '', estado: '' }} vaga={vaga} aoFechar={() => setEditando(false)} />}
      {vaga && excluindo && (
        <Excluir nome={t.vagas.excluir} texto={t.vagas.excluirTexto} caminho={`/vagas/${id}`} aoFechar={() => setExcluindo(false)} depois={() => void vai('/vagas', { replace: true })} />
      )}
    </>
  )
}
