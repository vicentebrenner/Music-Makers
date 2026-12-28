import { ChevronDown, Globe } from 'lucide-react'
import { useRef, useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { Brasil, EstadosUnidos } from './Bandeiras'
import { Escolha } from './Escolha'
import { EscolhaTema } from './EscolhaTema'
import { Suspenso } from './Suspenso'

export function Atalhos() {
  const { idioma, t, escolheIdioma } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const [aberto, setAberto] = useState(false)

  return (
    <>
      <button ref={botao} className="flex min-h-11 shrink-0 items-center gap-0.5 rounded-full px-2.5 transition-colors hover:bg-aba" aria-haspopup="dialog" aria-expanded={aberto} aria-label={t.idiomaETema} title={t.idiomaETema} onClick={() => setAberto(true)}>
        <Globe size={21} /> <ChevronDown size={15} className="text-suave" />
      </button>
      {aberto && (
        <Suspenso ancora={botao} rotulo={t.idiomaETema} aoFechar={() => setAberto(false)}>
            <div className="grid gap-4 p-2 md:w-[23rem]">
              <div>
                <p className="mb-2 font-semibold">{t.config.idioma}</p>
                <Escolha rotulo={t.config.idioma} atual={idioma} opcoes={[['pt-BR', 'Português', Brasil], ['en', 'English', EstadosUnidos]]} aoEscolher={escolheIdioma} />
              </div>
              <div>
                <p className="mb-2 font-semibold">{t.config.tema}</p>
                <EscolhaTema />
              </div>
            </div>
        </Suspenso>
      )}
    </>
  )
}
