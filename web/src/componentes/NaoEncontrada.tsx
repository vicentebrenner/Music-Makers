import { usePreferencias } from '../preferencias/contexto'
import { BotaoLink } from './Botao'

export function NaoEncontrada() {
  const { t } = usePreferencias()
  return (
    <main className="grid min-h-svh place-content-center justify-items-center gap-6 p-6 text-center">
      <title>{`${t.naoEncontrada.titulo} | Music Makers`}</title>
      <h1 className="max-w-[12ch] text-titulo">{t.naoEncontrada.titulo}</h1>
      <p className="text-suave">{t.naoEncontrada.texto}</p>
      <BotaoLink to="/">{t.naoEncontrada.voltar}</BotaoLink>
    </main>
  )
}
