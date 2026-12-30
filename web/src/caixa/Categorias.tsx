import { usePreferencias } from '../preferencias/contexto'
import { corDaCategoria } from './cores'
import { reais } from './dinheiro'

export function Categorias({ totais, escondido }: { totais: [nome: string, valor: number][]; escondido: boolean }) {
  const { t, idioma } = usePreferencias()
  const soma = totais.reduce((total, [, valor]) => total + valor, 0)

  return (
    <section className="min-w-0 rounded-xl bg-aba p-5">
      <h2 className="mb-4 text-2xl">{t.caixa.gastos}</h2>
      <ul className="grid grid-cols-1 gap-3.5">
        {totais.map(([nome, valor]) => (
          <li key={nome} title={`${nome}: ${new Intl.NumberFormat(idioma, { style: 'percent' }).format(valor / soma)}`}>
            <div className="flex flex-wrap justify-between gap-x-3 text-[15px]">
              <span className="min-w-0 truncate">{nome}</span>
              {!escondido && <b className="tabular-nums">{reais(valor, idioma)}</b>}
            </div>
            <i className="mt-1.5 block h-2.5 min-w-1 rounded-r transition-[width] duration-500" style={{ width: `${(valor / totais[0][1]) * 100}%`, background: corDaCategoria(nome, t) }} />
          </li>
        ))}
      </ul>
    </section>
  )
}
