import { Moon, Sun } from 'lucide-react'
import { usePreferencias } from '../preferencias/contexto'

const estilo = 'grid size-11 place-items-center rounded-full font-bold transition-colors hover:bg-aba'

export function Atalhos() {
  const { tema, idioma, t, escolheTema, escolheIdioma } = usePreferencias()
  const claro = tema === 'claro'
  const rotuloTema = claro ? t.usarTemaEscuro : t.usarTemaClaro
  const outro = idioma === 'en' ? 'PT' : 'EN'

  return (
    <div className="flex">
      <button
        className={estilo}
        aria-label={`${outro}: ${t.trocarIdioma}`}
        title={t.trocarIdioma}
        onClick={() => escolheIdioma(idioma === 'en' ? 'pt-BR' : 'en')}
      >
        {outro}
      </button>
      <button
        className={estilo}
        aria-label={rotuloTema}
        title={rotuloTema}
        onClick={() => escolheTema(claro ? 'escuro' : 'claro')}
      >
        {claro ? <Moon size={20} /> : <Sun size={20} />}
      </button>
    </div>
  )
}
