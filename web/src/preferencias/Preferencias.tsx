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

function escolhido<T extends string>(chave: string, opcoes: T[]): T | 'sistema' {
  try {
    return opcoes.find((opcao) => opcao === localStorage.getItem(chave)) ?? 'sistema'
  } catch {
    return 'sistema'
  }
}

const escuro = matchMedia('(prefers-color-scheme: dark)')
const temaDoSistema = (): Tema => (escuro.matches ? 'escuro' : 'claro')
const idiomaDoSistema = (): Idioma => (navigator.language.startsWith('pt') ? 'pt-BR' : 'en')

export function Preferencias({ children }: { children: ReactNode }) {
  // Mesma regra do public/preferencias.js, que roda antes da página aparecer
  const [sistema, setSistema] = useState({ tema: temaDoSistema(), idioma: idiomaDoSistema() })
  const [temaEscolhido, setTema] = useState(() => escolhido<Tema>('tema-escolhido', ['claro', 'escuro']))
  const [idiomaEscolhido, setIdioma] = useState(() => escolhido<Idioma>('idioma-escolhido', ['pt-BR', 'en']))
  const tema = temaEscolhido === 'sistema' ? sistema.tema : temaEscolhido
  const idioma = idiomaEscolhido === 'sistema' ? sistema.idioma : idiomaEscolhido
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
    const segue = () => setSistema({ tema: temaDoSistema(), idioma: idiomaDoSistema() })
    escuro.addEventListener('change', segue)
    addEventListener('languagechange', segue)
    return () => {
      escuro.removeEventListener('change', segue)
      removeEventListener('languagechange', segue)
    }
  }, [])

  const escolheTema = (novo: Tema | 'sistema') => {
    guarda('tema-escolhido', novo)
    setTema(novo)
  }
  const escolheIdioma = (novo: Idioma | 'sistema') => {
    guarda('idioma-escolhido', novo)
    setIdioma(novo)
  }

  return <ContextoPreferencias value={{ tema, idioma, temaEscolhido, idiomaEscolhido, t, escolheTema, escolheIdioma }}>{children}</ContextoPreferencias>
}
