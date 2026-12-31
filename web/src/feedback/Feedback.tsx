import { Star } from 'lucide-react'
import { useState } from 'react'
import { api, tenta, type SituacaoFeedback } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'

const CAMINHO = '/feedback'
const busca = () => memoria.invalidateQueries({ queryKey: [CAMINHO] })

function Nota() {
  const { t } = usePreferencias()
  const [nota, setNota] = useState(0)
  return (
    <fieldset>
      <legend className="mb-1.5 font-semibold">{t.feedback.nota}</legend>
      <div className="-mx-1 flex items-center">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="relative grid size-12 cursor-pointer place-items-center rounded-lg text-marca has-focus-visible:outline-2 has-focus-visible:outline-marca">
            <input type="radio" name="nota" value={n} required className="absolute inset-0 cursor-pointer opacity-0" aria-label={t.feedback.notas[n - 1]} onChange={() => setNota(n)} />
            <Star size={34} aria-hidden="true" className={n <= nota ? 'fill-current' : 'text-suave'} />
          </label>
        ))}
      </div>
      {/* A altura já fica guardada, para a janela não pular ao escolher */}
      <p className="mt-1 min-h-6 text-[15px] text-suave" aria-hidden="true">{nota ? t.feedback.notas[nota - 1] : t.feedback.escolha}</p>
    </fieldset>
  )
}

export function JanelaFeedback({ aoFechar }: { aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { dados } = useBusca<SituacaoFeedback>(CAMINHO)
  const [enviado, setEnviado] = useState(false)
  return (
    <Janela titulo={t.feedback.titulo} aoFechar={aoFechar}>
      {enviado || dados?.restam === 0 ? (
        <div className="grid gap-5">
          <p role="status" className="text-wrap">{enviado ? t.feedback.obrigado : t.feedback.limite}</p>
          <button type="button" className={`${estiloBotao} justify-center`} onClick={aoFechar}>{t.agenda.fechar}</button>
        </div>
      ) : (
        <Formulario
          botao={t.feedback.enviar}
          enviar={async ({ nota, texto }) => {
            await api('POST', CAMINHO, { nota: Number(nota), texto })
            setEnviado(true)
            void busca()
          }}
        >
          <Nota />
          <Texto rotulo={t.feedback.texto} name="texto" maxLength={1000} conta />
        </Formulario>
      )}
    </Janela>
  )
}

// Fica no fim da tela Início: chega depois do resto e não empurra nada
export function ConvidaFeedback() {
  const { t } = usePreferencias()
  const { dados } = useBusca<SituacaoFeedback>(CAMINHO)
  const [aberta, setAberta] = useState(false)
  if (!dados?.convida && !aberta) return null
  return (
    <section className="surge mt-6 flex flex-wrap items-center gap-4 rounded-xl bg-aba p-5 sm:p-6">
      <div className="min-w-52 flex-1">
        <h2 className="text-2xl">{t.feedback.convite}</h2>
        <p className="mt-1 text-wrap text-suave">{t.feedback.conviteTexto}</p>
      </div>
      <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
        <button type="button" className={`${estiloLeve} min-h-12 bg-fundo`} onClick={() => tenta(api('PUT', `${CAMINHO}/depois`).then(busca))}>{t.config.agoraNao}</button>
        <button type="button" className={`${estiloBotao} justify-center`} onClick={() => setAberta(true)}>{t.feedback.avaliar}</button>
      </div>
      {aberta && <JanelaFeedback aoFechar={() => setAberta(false)} />}
    </section>
  )
}
