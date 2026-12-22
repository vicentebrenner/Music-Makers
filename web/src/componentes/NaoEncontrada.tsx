import { usePreferencias } from '../preferencias/contexto'
import { BotaoLink } from './Botao'
import { Desmontada } from './Desmontada'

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
    </main>
  )
}
