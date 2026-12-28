import { Megaphone, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api, tenta, type Vaga } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { Compartilhar, estiloPequeno } from '../componentes/Compartilhar'
import { estiloLeve } from '../componentes/estilos'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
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
  const [ocupado, setOcupado] = useState(false)
  const gestor = vaga && bandas.find((b) => b.banda.id === vaga.banda.id)?.gestor

  const troca = async ({ titulo, instrumento, descricao, nivel, cidade, estado, quantidade, dataLimite, status }: Vaga) => {
    setOcupado(true)
    await tenta(api('PUT', `/vagas/${id}`, { titulo, instrumento, descricao, nivel, cidade, estado, quantidade, dataLimite, status: status === 'ABERTA' ? 'PAUSADA' : 'ABERTA' }))
    await memoria.invalidateQueries()
    setOcupado(false)
  }

  return (
    <>
      <Titulo voltar={{ para: '/vagas', nome: t.vagas.titulo }} texto={vaga?.titulo ?? t.vagas.titulo}>
        {vaga && (
          <div className="flex flex-wrap items-center gap-1.5">
            {gestor && vaga.status !== 'PREENCHIDA' && (
              <button className={`${estiloLeve} bg-aba`} disabled={ocupado} onClick={() => void troca(vaga)}>{vaga.status === 'ABERTA' ? <Pause size={18} /> : <Play size={18} />} {vaga.status === 'ABERTA' ? t.vagas.pausar : t.vagas.reabrir}</button>
            )}
            {vaga.aberta && <Compartilhar className={`${estiloPequeno} bg-aba ${gestor ? 'max-sm:px-3.5 max-sm:[&>span]:sr-only' : ''}`} titulo={`${vaga.titulo} · ${vaga.banda.nome}`} caminho={`/v/${vaga.id}`} />}
            {gestor && (
              <>
                <BotaoIcone nome={t.agenda.editar} Icone={Pencil} className="bg-aba" aoClicar={() => setEditando(true)} />
                <BotaoIcone nome={t.agenda.excluir} Icone={Trash2} className="bg-aba" aoClicar={() => setExcluindo(true)} />
              </>
            )}
          </div>
        )}
      </Titulo>
      {sumiu ? <Vazio Icone={Megaphone} texto={t.vagas.sumiu} /> : falhou && <Falha tentar={recarrega} />}
      {!vaga && !falhou && <Carregando quantos={1} className="" />}
      {vaga && <DetalheVaga vaga={vaga} onde="painel" />}
      {vaga?.aberta && !gestor && <DenunciarVaga vaga={vaga} />}
      {vaga && gestor && <Candidatos vaga={vaga} />}
      {vaga && editando && <FormularioVaga banda={{ ...vaga.banda, cidade: '', estado: '' }} vaga={vaga} aoFechar={() => setEditando(false)} />}
      {vaga && excluindo && (
        <Excluir nome={t.vagas.excluir} texto={t.vagas.excluirTexto} caminho={`/vagas/${id}`} aoFechar={() => setExcluindo(false)} depois={() => void vai('/vagas', { replace: true })} />
      )}
    </>
  )
}
