import { ChevronRight, CircleCheck, Flag, Gauge, MailX, type LucideIcon } from 'lucide-react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { limites, PERTO, type DadosSaude } from './limites'
import { numero } from './numero'
import { Principais, type Resumo } from './Principais'

export function Inicio() {
  const { dados: denuncias, falhou: semDenuncias } = useBusca<number>('/denuncias/total')
  const { dados: saude, falhou: semSaude } = useBusca<DadosSaude>('/saude')
  const { dados: resumo, falhou, recarrega } = useBusca<Resumo>('/resumo')

  const atencao: [LucideIcon, string, string, string][] = []
  if (denuncias) atencao.push([Flag, `${numero(denuncias)} ${denuncias === 1 ? 'denúncia aberta' : 'denúncias abertas'}`, 'Alguém apontou um problema. Abra, confira e decida.', '#denuncias'])
  if (saude) {
    for (const l of limites(saude)) if (l.parte >= PERTO) atencao.push([Gauge, `${l.nome}: ${Math.round(l.parte)}% do limite`, l.fazer, '#saude'])
    if (saude.falhasMes) atencao.push([MailX, `${numero(saude.falhasMes)} ${saude.falhasMes === 1 ? 'e-mail falhou' : 'e-mails falharam'} neste mês`, 'Quem não recebeu pode estar sem conseguir entrar. Confira no painel do Resend.', '#saude'])
  }
  const pronto = denuncias !== undefined && saude !== undefined

  return (
    <>
      <Titulo texto="Início" descricao="O que precisa de você agora e, embaixo, como o app está indo." />
      <h2 className="mb-4 text-2xl">Precisa de atenção</h2>
      {(semDenuncias || semSaude || falhou) && <Falha tentar={() => void recarrega()} />}
      {!pronto && !semDenuncias && !semSaude && <Carregando quantos={1} className="" />}
      {pronto && atencao.length === 0 && <p className="flex items-center gap-4 rounded-[28px] bg-aba p-5 text-wrap"><CircleCheck size={26} className="shrink-0 text-entrada" aria-hidden="true" /> <span><b className="block">Tudo certo</b>Nenhuma denúncia aberta, nenhum limite perto do fim e nenhum e-mail com falha.</span></p>}
      <ul className="grid grid-cols-1 gap-2">
        {atencao.map(([Icone, titulo, texto, para]) => (
          <li key={titulo}>
            <a href={para} className="flex items-center gap-4 rounded-[28px] bg-erro p-5 text-erro-tinta transition-[filter] hover:brightness-95 dark:hover:brightness-125">
              <Icone size={24} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 text-wrap"><b className="block">{titulo}</b>{texto}</span>
              <ChevronRight size={20} className="shrink-0" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 mb-4 text-2xl">Números</h2>
      {!resumo && !falhou && <Carregando />}
      {resumo && <Principais resumo={resumo} />}
    </>
  )
}
