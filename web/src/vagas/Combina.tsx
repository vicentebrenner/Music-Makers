import { Check } from 'lucide-react'
import type { Combina as Dados } from '../api/cliente'
import { Etiqueta } from '../componentes/Etiqueta'
import { Simbolo } from '../componentes/Logo'
import { usePreferencias } from '../preferencias/contexto'

// Abaixo disso a tela só mostra o número, sem recomendar
const RECOMENDA = 60

// Mesma cidade já diz que o estado é o mesmo
const visiveis = ({ motivos }: Dados) => motivos.filter((m) => m !== 'ESTADO' || !motivos.includes('CIDADE'))

export function SeloCombina({ dados }: { dados: Dados }) {
  const { t } = usePreferencias()
  if (!dados.motivos.length) return null
  return <Etiqueta className={dados.percentual >= RECOMENDA ? 'bg-(--t-selo) text-(--t-selo-tinta)' : 'bg-fundo'}>{t.inicio.combina} {dados.percentual}%</Etiqueta>
}

export function Motivos({ dados }: { dados: Dados }) {
  const { t } = usePreferencias()
  return (
    <ul className="flex flex-wrap gap-1.5 empty:hidden">
      {visiveis(dados).map((m) => <li key={m}><Etiqueta Icone={Check}>{t.vagas.motivos[m]}</Etiqueta></li>)}
    </ul>
  )
}

export function Combina({ dados }: { dados: Dados }) {
  const { t, idioma } = usePreferencias()
  const motivos = visiveis(dados).map((m) => t.vagas.motivos[m])
  if (motivos.length === 0) return null
  const recomenda = dados.percentual >= RECOMENDA
  const frase = new Intl.ListFormat(idioma).format(motivos.map((m, i) => (i ? m.toLowerCase() : m)))
  return (
    <div className="mt-5 flex items-center gap-3.5 rounded-3xl bg-fundo p-4">
      {recomenda && <Simbolo className="size-11" />}
      <p className="min-w-0 text-wrap">
        <b className="block">{recomenda ? `${t.inicio.recomenda} · ${dados.percentual}%` : `${t.inicio.combina} ${dados.percentual}%`}</b>
        <span className="text-[15px] text-suave">{frase}</span>
      </p>
    </div>
  )
}
