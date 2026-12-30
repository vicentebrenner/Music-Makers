import { Foto } from '../componentes/Foto'
import { usePreferencias } from '../preferencias/contexto'
import { reais } from './dinheiro'
import type { pagoPorPessoa } from './somas'

export function Pessoas({ totais, escondido }: { totais: ReturnType<typeof pagoPorPessoa>; escondido: boolean }) {
  const { t, idioma } = usePreferencias()
  return (
    <section className="min-w-0 rounded-xl bg-aba p-5">
      <h2 className="mb-2 text-2xl">{t.caixa.porPessoa}</h2>
      <ul>
        {totais.map(({ pessoa, pago, falta }) => (
          <li key={pessoa.id} className="flex min-h-14 items-center gap-3 border-t border-linha py-2 first:border-0">
            <Foto foto={pessoa.foto} className="size-9" />
            <span className="min-w-0 flex-1 font-semibold break-words">{pessoa.nome}</span>
            {!escondido && (
              <span className="text-right whitespace-nowrap tabular-nums">
                {pago > 0 && <b className="block">{reais(pago, idioma)}</b>}
                {falta > 0 && <span className="block text-[15px] text-suave">{t.caixa.aPagar}: {reais(falta, idioma)}</span>}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
