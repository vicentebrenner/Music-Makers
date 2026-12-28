import { Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import sneakySnitch from '../inicio/gravacoes/sneaky-snitch.mp3'
import { tocaGravacao } from '../inicio/instrumentos/som'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoLink } from './Botao'
import { estiloLeve } from './estilos'
import { Topo } from './Moldura'
import { Quebrado } from './Quebrado'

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
    <>
      <button className={`${estiloLeve} border-2 border-tinta/25`} onClick={() => setTocando(!tocando)}>
        <Icone size={16} fill="currentColor" aria-hidden="true" />
        {tocando ? t.naoEncontrada.parar : t.naoEncontrada.ouvir}
      </button>
      {/* A licença da música exige o crédito com os links */}
      <p className="absolute right-4 bottom-3 text-[12px] text-suave">
        Sneaky Snitch ({t.naoEncontrada.trecho}), <a className="underline" href="https://incompetech.com" target="_blank" rel="noreferrer">Kevin MacLeod</a>,{' '}
        <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
      </p>
    </>
  )
}

export function NaoEncontrada({ texto }: { texto?: string }) {
  const { t } = usePreferencias()
  return (
    <div className="relative flex min-h-svh flex-col">
      <title>{`${t.naoEncontrada.titulo} | Music Makers`}</title>
      <meta name="robots" content="noindex" />
      <Topo />
      <main className="grid flex-1 place-content-center justify-items-center gap-4 overflow-x-clip p-6 pb-16 text-center">
        <Quebrado />
        <div>
          <p className="font-bold text-suave">{t.naoEncontrada.erro}</p>
          <h1 className="mt-2 text-[clamp(2.25rem,5vw,4rem)]">{t.naoEncontrada.titulo}</h1>
        </div>
        <p className="mb-3 text-apoio text-suave">{texto ?? t.naoEncontrada.texto}</p>
        <BotaoLink className="min-h-15 px-9 text-xl" to="/">{t.naoEncontrada.voltar}</BotaoLink>
        <Trilha />
      </main>
    </div>
  )
}
