import { Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import sneakySnitch from '../inicio/gravacoes/sneaky-snitch.mp3'
import { tocaGravacao } from '../inicio/instrumentos/som'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoLink } from './Botao'
import { Desmontada } from './Desmontada'
import { estiloLeve } from './estilos'

function Trilha() {
  const { t } = usePreferencias()
  const [tocando, setTocando] = useState(false)
  useEffect(() => {
    if (!tocando) return
    let saiu = false
    let fim = 0
    let para = () => {}
    tocaGravacao(sneakySnitch)
      .then((comeca) => {
        if (saiu) return
        const trecho = comeca()
        para = trecho.para
        fim = window.setTimeout(() => setTocando(false), trecho.dura * 1000)
      })
      .catch(() => saiu || setTocando(false))
    return () => {
      saiu = true
      clearTimeout(fim)
      para()
    }
  }, [tocando])

  const Icone = tocando ? Pause : Play
  return (
    <div className="grid justify-items-center gap-3 text-[15px] text-suave">
      <button className={`${estiloLeve} bg-aba text-tinta`} onClick={() => setTocando(!tocando)}>
        <Icone size={18} fill="currentColor" aria-hidden="true" />
        {tocando ? t.naoEncontrada.parar : t.naoEncontrada.ouvir}
      </button>
      <p>
        Sneaky Snitch ({t.naoEncontrada.trecho}), <a className="underline" href="https://incompetech.com" target="_blank" rel="noreferrer">Kevin MacLeod</a>,{' '}
        <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
      </p>
    </div>
  )
}

export function NaoEncontrada({ texto }: { texto?: string }) {
  const { t } = usePreferencias()
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-6 overflow-x-clip p-6 text-center">
      <title>{`${t.naoEncontrada.titulo} | Music Makers`}</title>
      <meta name="robots" content="noindex" />
      <Desmontada />
      <h1 className="max-w-[12ch] text-titulo">{t.naoEncontrada.titulo}</h1>
      <p className="text-apoio text-suave">{texto ?? t.naoEncontrada.texto}</p>
      <BotaoLink to="/">{t.naoEncontrada.voltar}</BotaoLink>
      <Trilha />
    </main>
  )
}
