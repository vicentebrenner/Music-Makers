import type { Lancamento } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { corDaCategoria } from './cores'
import { reais } from './dinheiro'

export function Categorias({ lancamentos }: { lancamentos: Lancamento[] }) {
  const { t, idioma } = usePreferencias()
  const totais = new Map<string, number>()
  for (const l of lancamentos) if (l.tipo === 'DESPESA' && l.status === 'PAGO') totais.set(l.categoria, (totais.get(l.categoria) ?? 0) + l.valor)
  const ordem = [...totais].sort(([, a], [, b]) => b - a)
  const soma = ordem.reduce((total, [, valor]) => total + valor, 0)

  return (
    <section className="min-w-0 rounded-[28px] bg-aba p-5">
      <h2 className="mb-4 text-2xl">{t.caixa.gastos}</h2>
      <ul className="grid grid-cols-1 gap-3.5">
        {ordem.map(([nome, valor]) => (
          <li key={nome} title={`${nome}: ${new Intl.NumberFormat(idioma, { style: 'percent' }).format(valor / soma)}`}>
            <div className="flex flex-wrap justify-between gap-x-3 text-[15px]">
              <span className="min-w-0 truncate">{nome}</span>
              <b className="tabular-nums">{reais(valor, idioma)}</b>
            </div>
            <i className="mt-1.5 block h-2.5 min-w-1 rounded-r transition-[width] duration-500" style={{ width: `${(valor / ordem[0][1]) * 100}%`, background: corDaCategoria(nome, t) }} />
          </li>
        ))}
      </ul>
    </section>
  )
}
