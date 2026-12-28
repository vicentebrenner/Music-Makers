import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { usePreferencias } from '../preferencias/contexto'
import { BotaoIcone } from './BotaoIcone'
import { estiloCampo, estiloLeve } from './estilos'

const MAXIMO = 6

// O servidor guarda um link por linha
export function CampoVideos({ name, inicial }: { name: string; inicial?: string | null }) {
  const { t } = usePreferencias()
  const [links, setLinks] = useState(() => (inicial ?? '').split('\n').filter((l) => l.trim()))
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 flex w-full justify-between gap-3 font-semibold">{t.perfil.videos} <span className="font-medium text-suave">{links.length}/{MAXIMO}</span></legend>
      <ul className="grid gap-2">
        {links.map((link, i) => (
          <li key={i} className="flex items-center gap-1">
            <input
              aria-label={`${t.perfil.linkVideo} ${i + 1}`}
              inputMode="url"
              placeholder="https://"
              autoFocus={!link}
              className={estiloCampo}
              value={link}
              onChange={(e) => setLinks(links.with(i, e.target.value))}
            />
            <BotaoIcone nome={t.perfil.tirarVideo} alvo={String(i + 1)} Icone={X} aoClicar={() => setLinks(links.filter((_, outro) => outro !== i))} />
          </li>
        ))}
      </ul>
      {links.length < MAXIMO && (
        <button type="button" className={`${estiloLeve} mt-2 bg-fundo`} onClick={() => setLinks([...links, ''])}><Plus size={18} /> {t.perfil.maisVideo}</button>
      )}
      <input type="hidden" name={name} value={links.map((l) => l.trim()).filter(Boolean).join('\n')} />
    </fieldset>
  )
}
