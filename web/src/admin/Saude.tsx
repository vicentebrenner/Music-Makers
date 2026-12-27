import { ExternalLink } from 'lucide-react'
import { useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Falha } from '../componentes/Falha'
import { Titulo } from '../componentes/Titulo'
import { botao, quando } from './comum'
import { numero } from './numero'

type DadosSaude = { emailsHoje: number; emailsMes: number; falhasMes: number; bancoTamanho: number; arquivosTamanho: number; arquivos: number; ligadoDesde: string }

// Limites dos planos grátis do Resend e do Supabase, conferidos em 27/12/2026
const EMAILS_DIA = 100
const EMAILS_MES = 3000
const BANCO_MB = 500
const ARQUIVOS_MB = 1024

const PAINEIS = {
  Sentry: 'https://sentry.io',
  Render: 'https://dashboard.render.com',
  Cloudflare: 'https://dash.cloudflare.com',
  Supabase: 'https://supabase.com/dashboard',
  Resend: 'https://resend.com/emails',
  UptimeRobot: 'https://dashboard.uptimerobot.com',
}

const mb = (bytes: number) => bytes / 1024 / 1024

export function Saude() {
  const { dados: d, falhou, recarrega } = useBusca<DadosSaude>('/saude')
  return (
    <>
      <Titulo texto="Saúde" descricao="Quanto já foi usado dos planos grátis." />
      {falhou && <Falha tentar={() => void recarrega()} />}
      {!d && !falhou && <Carregando />}
      {d && (
        <div className="grid gap-3 md:grid-cols-2">
          <Medidor nome="E-mails hoje" usado={d.emailsHoje} limite={EMAILS_DIA} unidade="" />
          <Medidor nome="E-mails no mês" usado={d.emailsMes} limite={EMAILS_MES} unidade="" detalhe={d.falhasMes ? `${numero(d.falhasMes)} ${d.falhasMes === 1 ? 'falha' : 'falhas'} neste mês` : 'Nenhuma falha neste mês'} />
          <Medidor nome="Banco de dados" usado={mb(d.bancoTamanho)} limite={BANCO_MB} unidade=" MB" />
          <Medidor nome="Arquivos" usado={mb(d.arquivosTamanho)} limite={ARQUIVOS_MB} unidade=" MB" detalhe={`${numero(d.arquivos)} ${d.arquivos === 1 ? 'arquivo' : 'arquivos'}`} />
        </div>
      )}
      <section className="mt-3 rounded-[28px] bg-aba p-5">
        <h2 className="text-2xl">Painéis</h2>
        <p className="mt-2 text-[15px] text-wrap text-suave">Erros, visitas e horas de servidor ficam no painel de cada serviço.{d && ` Servidor ligado desde ${quando(d.ligadoDesde)}.`}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(PAINEIS).map(([nome, endereco]) => (
            <a key={nome} className={botao} href={endereco} target="_blank" rel="noreferrer">{nome} <ExternalLink size={16} aria-hidden="true" /></a>
          ))}
        </div>
      </section>
    </>
  )
}

function Medidor({ nome, usado, limite, unidade, detalhe }: { nome: string; usado: number; limite: number; unidade: string; detalhe?: string }) {
  const parte = Math.min(100, (usado / limite) * 100)
  const alto = parte >= 80
  return (
    <section className="min-w-0 rounded-[28px] bg-aba p-5">
      <h2 className="text-base !leading-snug !font-semibold !tracking-normal">{nome}</h2>
      <p className="mt-2 text-suave"><strong className="text-[clamp(1.75rem,4vw,2.5rem)] leading-none font-[850] tracking-tight text-tinta">{numero(Math.round(usado))}</strong> de {numero(limite)}{unidade}</p>
      <i className="mt-3 block h-3 overflow-hidden rounded bg-fundo"><b className={`block h-full rounded ${alto ? 'bg-erro-tinta' : 'bg-suave'}`} style={{ width: `${parte}%` }} /></i>
      {alto && <p className="mt-2 text-[15px] font-semibold text-erro-tinta">Perto do limite</p>}
      {detalhe && <p className="mt-2 text-[15px] text-suave">{detalhe}</p>}
    </section>
  )
}
