import { useBusca } from '../api/useBusca'
import { usePreferencias } from '../preferencias/contexto'
import { reais } from './dinheiro'

const QUANTOS = 6
const ALTURA = 88
const ROTULO = 24

type Props = { bandaId: number; hoje: string; escolhido?: string; escondido: boolean; aoEscolher: (mes: string) => void }

export function Meses({ bandaId, hoje, escolhido, escondido, aoEscolher }: Props) {
  const { t, idioma } = usePreferencias()
  const { dados } = useBusca<{ mes: string; saldo: number }[]>(`/financeiro/banda/${bandaId}/meses`)
  // Um mês só não mostra evolução
  if (!dados || dados.length < 2) return null

  const [ano, mes] = hoje.split('-').map(Number)
  const meses = Array.from({ length: QUANTOS }, (_, i) => {
    const inicio = new Date(ano, mes - QUANTOS + i, 1)
    const chave = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}`
    return { inicio, chave, saldo: dados.find((d) => d.mes === chave)?.saldo ?? 0 }
  })
  const maior = Math.max(0, ...meses.map((m) => m.saldo))
  const menor = Math.min(0, ...meses.map((m) => m.saldo))
  const escala = ALTURA / (maior - menor || 1)
  const curto = new Intl.NumberFormat(idioma, { notation: 'compact', maximumFractionDigits: 1 })
  const nomeCurto = new Intl.DateTimeFormat(idioma, { month: 'short' })
  const nomeLongo = new Intl.DateTimeFormat(idioma, { month: 'long', year: 'numeric' })

  return (
    <section className="min-w-0 rounded-xl bg-aba p-5">
      <h2 className="mb-3 text-2xl">{t.caixa.porMes}</h2>
      <ul className="grid grid-cols-6">
        {meses.map(({ inicio, chave, saldo }) => {
          const rotulo = saldo !== 0 && !escondido && <span className="text-[13px] leading-6 font-bold whitespace-nowrap tabular-nums">{curto.format(saldo)}</span>
          const altura = Math.max(Math.abs(saldo) * escala, 3)
          const mes = nomeCurto.format(inicio).replace('.', '')
          const descricao = escondido ? nomeLongo.format(inicio) : `${nomeLongo.format(inicio)}: ${reais(saldo, idioma)}`
          return (
            <li key={chave}>
              <button
                className="group block w-full rounded-xl transition-colors hover:bg-fundo aria-pressed:bg-fundo"
                aria-pressed={chave === escolhido}
                aria-label={`${saldo && !escondido ? `${curto.format(saldo)} ` : ''}${mes}, ${descricao}`}
                title={descricao}
                onClick={() => aoEscolher(chave)}
              >
                <span className="flex flex-col items-center justify-end" style={{ height: maior * escala + ROTULO }}>
                  {saldo > 0 && <>{rotulo}<i className="block w-5 rounded-t bg-entrada" style={{ height: altura }} /></>}
                </span>
                <span className="flex flex-col items-center border-t-2 border-suave/40" style={{ height: menor < 0 ? -menor * escala + ROTULO : undefined }}>
                  {saldo < 0 && <><i className="block w-5 rounded-b bg-erro-tinta" style={{ height: altura }} />{rotulo}</>}
                </span>
                <span className="block py-1.5 text-[13px] text-suave">{mes}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
