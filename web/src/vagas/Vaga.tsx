import { EllipsisVertical, Megaphone, Pause, Pencil, Play, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { api, tenta, type Vaga } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Menu, type AcaoDoItem } from '../componentes/Acoes'
import { Carregando } from '../componentes/Carregando'
import { Compartilhar, estiloPequeno } from '../componentes/Compartilhar'
import { Excluir } from '../componentes/Excluir'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Candidatos } from './Candidatos'
import { DenunciarVaga } from './DenunciarVaga'
import { DetalheVaga } from './Detalhe'
import { prazoDa } from './prazo'
import { FormularioVaga } from './FormularioVaga'

export function PaginaVaga() {
  const { t, idioma } = usePreferencias()
  const vai = useNavigate()
  const { bandas } = useBanda()
  const id = Number(useParams().id)
  const { dados: vaga, falhou, sumiu, recarrega } = useBusca<Vaga>(`/publico/vagas/${id}`)
  const [editando, setEditando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const gestor = vaga && bandas.find((b) => b.banda.id === vaga.banda.id)?.gestor

  const troca = async ({ titulo, instrumento, descricao, nivel, cidade, estado, quantidade, dataLimite, pagamento, ensaios, status }: Vaga) => {
    await tenta(api('PUT', `/vagas/${id}`, { titulo, instrumento, descricao, nivel, cidade, estado, quantidade, dataLimite, pagamento, ensaios, status: status === 'ABERTA' ? 'PAUSADA' : 'ABERTA' }))
    await memoria.invalidateQueries()
  }

  return (
    <>
      <Titulo voltar={{ para: '/vagas', nome: t.vagas.titulo }} texto={vaga?.titulo ?? t.vagas.titulo}>
        {vaga && (
          <div className="flex items-center gap-2">
            {vaga.aberta && <Compartilhar className={`${estiloPequeno} bg-aba`} titulo={`${vaga.titulo} · ${vaga.banda.nome}`} caminho={`/v/${vaga.id}`} />}
            {gestor && (
              <Menu
                alvo={vaga.titulo}
                className={`${estiloPequeno} bg-aba`}
                conteudo={<><EllipsisVertical size={17} /> {t.show.mais}</>}
                itens={[
                  [t.agenda.editar, Pencil, () => setEditando(true)],
                  ...(vaga.status === 'PREENCHIDA' ? [] : [[vaga.status === 'ABERTA' ? t.vagas.pausar : t.vagas.reabrir, vaga.status === 'ABERTA' ? Pause : Play, () => void troca(vaga)] as AcaoDoItem]),
                  [t.agenda.excluir, Trash2, () => setExcluindo(true)],
                ]}
              />
            )}
          </div>
        )}
      </Titulo>
      {sumiu ? <Vazio Icone={Megaphone} texto={t.vagas.sumiu} /> : falhou && <Falha tentar={recarrega} />}
      {!vaga && !falhou && <Carregando quantos={1} className="" />}
      {vaga && !gestor && <DetalheVaga vaga={vaga} onde="painel" />}
      {/* Quem publicou vem pelos candidatos: a vaga vira um resumo ao lado, ou duas linhas no celular */}
      {vaga && gestor && (
        <div className="grid grid-cols-1 items-start gap-x-6 gap-y-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <p className="text-wrap text-suave lg:hidden">
            {[vaga.status !== 'ABERTA' && t.vagas.status[vaga.status], noIdioma(vaga.instrumento, instrumentos, idioma), vaga.nivel && noIdioma(vaga.nivel, niveis, idioma), lugar(vaga), vaga.pagamento && t.vagas.pagamentos[vaga.pagamento], vaga.ensaios, vaga.dataLimite && `${t.vagas.ateDia} ${prazoDa(vaga, idioma)}`].filter(Boolean).join(' · ')}
          </p>
          <div className="min-w-0"><Candidatos vaga={vaga} /></div>
          <aside className="max-lg:hidden" aria-label={vaga.titulo}><DetalheVaga vaga={vaga} onde="painel" /></aside>
        </div>
      )}
      {vaga?.aberta && !gestor && <DenunciarVaga vaga={vaga} />}
      {vaga && editando && <FormularioVaga banda={{ ...vaga.banda, cidade: '', estado: '' }} vaga={vaga} aoFechar={() => setEditando(false)} />}
      {vaga && excluindo && (
        <Excluir nome={t.vagas.excluir} texto={t.vagas.excluirTexto} caminho={`/vagas/${id}`} aoFechar={() => setExcluindo(false)} depois={() => void vai('/vagas', { replace: true })} />
      )}
    </>
  )
}
