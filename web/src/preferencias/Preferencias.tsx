import { useEffect, useState, type ReactNode } from 'react'
import { ContextoPreferencias, type Idioma, type Tema } from './contexto'
import { en } from './en'
import { pt } from './pt'

const textos = { 'pt-BR': pt, en }
const raiz = document.documentElement

function guarda(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor)
  } catch {
    // Navegador sem armazenamento: vale só para esta visita
  }
}

function temaFoiEscolhido() {
  try {
    return localStorage.getItem('tema') !== null
  } catch {
    return false
  }
}

export function Preferencias({ children }: { children: ReactNode }) {
  // public/preferencias.js já decidiu os valores iniciais
  const [tema, setTema] = useState(raiz.dataset.tema as Tema)
  const [idioma, setIdioma] = useState(raiz.lang as Idioma)
  const t = textos[idioma]

  useEffect(() => {
    raiz.dataset.tema = tema
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', tema === 'claro' ? '#ffffff' : '#111113')
  }, [tema])

  useEffect(() => {
    raiz.lang = idioma
    document.querySelector('meta[name=description]')?.setAttribute('content', t.descricao)
  }, [idioma, t])

  useEffect(() => {
    const aparelho = matchMedia('(prefers-color-scheme: dark)')
    const segue = () => !temaFoiEscolhido() && setTema(aparelho.matches ? 'escuro' : 'claro')
    aparelho.addEventListener('change', segue)
    return () => aparelho.removeEventListener('change', segue)
  }, [])

  const escolheTema = (novo: Tema) => {
    guarda('tema', novo)
    setTema(novo)
  }
  const escolheIdioma = (novo: Idioma) => {
    guarda('idioma', novo)
    setIdioma(novo)
  }

  return <ContextoPreferencias value={{ tema, idioma, t, escolheTema, escolheIdioma }}>{children}</ContextoPreferencias>
}
