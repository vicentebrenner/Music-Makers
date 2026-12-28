import { ExternalLink } from 'lucide-react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { botao, quando } from './comum'
import { limites, PERTO, type DadosSaude } from './limites'
import { numero } from './numero'

const PAINEIS = [
  ['Sentry', 'https://sentry.io', 'erros do servidor'],
  ['Render', 'https://dashboard.render.com', 'horas do servidor e publicação'],
  ['Cloudflare', 'https://dash.cloudflare.com', 'visitas e tela de espera'],
  ['Supabase', 'https://supabase.com/dashboard', 'banco e arquivos'],
  ['Resend', 'https://resend.com/emails', 'e-mails enviados'],
  ['UptimeRobot', 'https://dashboard.uptimerobot.com', 'quedas do site'],
]

export function Saude() {
  const { dados: d, falhou, recarrega } = useBusca<DadosSaude>('/saude')
  return (
    <>
      <Titulo texto="Saúde" descricao="Quanto já foi usado dos planos grátis. Uma barra perto do fim fica vermelha e diz o que fazer." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!d && !falhou && <Carregando />}
      {d && (
        <div className="grid gap-3 md:grid-cols-2">
          {limites(d).map((l) => {
            const alto = l.parte >= PERTO
            return (
              <section key={l.nome} className="min-w-0 rounded-[28px] bg-aba p-5">
                <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{l.nome}</h2>
                <p className="mt-2 text-suave"><strong className="text-[clamp(1.75rem,4vw,2.5rem)] leading-none font-[850] tracking-tight text-tinta">{numero(Math.round(l.usado))}</strong> de {numero(l.limite)}{l.unidade}</p>
                <i className="mt-3 block h-3 overflow-hidden rounded bg-fundo"><b className={`block h-full rounded ${alto ? 'bg-erro-tinta' : 'bg-suave'}`} style={{ width: `${l.parte}%` }} /></i>
                <p className="mt-3 text-[15px] text-wrap text-suave">{l.explica}</p>
                {l.nome === 'Arquivos' && <p className="mt-1 text-[15px] text-suave">{numero(d.arquivos)} {d.arquivos === 1 ? 'arquivo guardado' : 'arquivos guardados'}.</p>}
                {l.nome === 'E-mails no mês' && d.falhasMes > 0 && <p className="mt-1 text-[15px] font-semibold text-erro-tinta">{numero(d.falhasMes)} {d.falhasMes === 1 ? 'falhou' : 'falharam'}. Veja o motivo no painel do Resend.</p>}
                {alto && <p className="mt-2 text-[15px] font-semibold text-wrap text-erro-tinta">Perto do limite. {l.fazer}</p>}
              </section>
            )
          })}
        </div>
      )}
      <section className="mt-3 rounded-[28px] bg-aba p-5">
        <h2 className="text-2xl">Painéis</h2>
        <p className="mt-2 text-[15px] text-wrap text-suave">O que não aparece aqui fica no painel de cada serviço.{d && ` Servidor ligado desde ${quando(d.ligadoDesde)}: ele desliga sozinho das 21h às 11h.`}</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {PAINEIS.map(([nome, endereco, para]) => (
            <li key={nome}><a className={`${botao} w-full !justify-between py-2 text-left`} href={endereco} target="_blank" rel="noreferrer"><span><b className="block">{nome}</b><span className="font-medium text-suave">{para}</span></span> <ExternalLink size={16} className="shrink-0" aria-hidden="true" /></a></li>
          ))}
        </ul>
      </section>
    </>
  )
}
