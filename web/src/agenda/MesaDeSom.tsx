import type { Evento, Resposta } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'

const LUZES = 8
// Quantas luzes acendem, a cor delas e a altura do botão, de 0 a 100
const niveis: Record<Resposta, [number, string, number]> = { VOU: [8, 'bg-vou', 100], TALVEZ: [5, 'bg-talvez', 55], NAO_VOU: [2, 'bg-nao-vou', 0] }

// Cada integrante é um canal da mesa: o botão sobe quando ele confirma
export function MesaDeSom({ pessoas }: { pessoas: NonNullable<Evento['pessoas']> }) {
  const { t } = usePreferencias()
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(56px,1fr))] gap-y-6">
      {pessoas.map(({ nome, resposta }, i) => {
        const [acesas, cor, altura] = resposta ? niveis[resposta] : [0, '', 0]
        return (
          <li key={i} className="grid content-start justify-items-center border-l border-linha px-1 text-center">
            <span className="grid gap-[3px]" aria-hidden="true">
              {Array.from({ length: LUZES }, (_, n) => <i key={n} className={`h-1.5 w-5 rounded-[2px] ${LUZES - n <= acesas ? cor : 'bg-tinta/10'}`} />)}
            </span>
            <span className="trilho" aria-hidden="true"><i style={{ bottom: `${altura}%` }} /></span>
            <b className="w-full truncate" title={nome}>{nome.split(' ')[0]}</b>
            <span className="text-[14px] leading-tight text-suave">{resposta ? t.agenda.respostas[resposta] : t.agenda.semResposta}</span>
          </li>
        )
      })}
    </ul>
  )
}
