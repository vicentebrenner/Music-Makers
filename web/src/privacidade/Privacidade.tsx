import { Check, Cookie, Database, Download, Eye, HandHeart, HeartHandshake, Hourglass, Lock, Share2, UserCheck, X } from 'lucide-react'
import { useState } from 'react'
import { Documento } from '../componentes/Documento'
import { Escolha } from '../componentes/Escolha'
import { usePreferencias } from '../preferencias/contexto'

export function Privacidade() {
  const { t } = usePreferencias()
  return (
    <Documento
      {...t.privacidade}
      icones={[Database, HandHeart, Eye, Share2, Cookie, Hourglass, UserCheck]}
      iconesDoResumo={[HeartHandshake, Lock, Download]}
      extras={{ 2: <QuemVe />, 5: <Prazos /> }}
    />
  )
}

function QuemVe() {
  const { quemVe } = usePreferencias().t.privacidade
  const [quem, setQuem] = useState('0')
  return (
    <div className="mt-6 max-w-xl rounded-xl bg-fundo p-4 sm:p-5">
      <h3 className="mb-3 font-bold">{quemVe.titulo}</h3>
      <Escolha rotulo={quemVe.titulo} atual={quem} opcoes={quemVe.quem.map((nome, i) => [String(i), nome])} aoEscolher={setQuem} />
      <dl className="mt-2 divide-y divide-linha" aria-live="polite">
        {quemVe.linhas.map(([nome, ve]) => {
          const resposta = ve[Number(quem)]
          const nao = resposta === 'nao'
          return (
            <div key={nome} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-2.5">
              <dt>{nome}</dt>
              <dd className={`flex items-center gap-1.5 font-bold ${nao ? 'text-suave' : ''}`}>{nao ? <X size={17} aria-hidden="true" /> : <Check size={17} className="text-entrada" aria-hidden="true" />} {resposta === 'sim' ? quemVe.sim : nao ? quemVe.nao : resposta}</dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

function Prazos() {
  const { prazos } = usePreferencias().t.privacidade
  return (
    <dl className="mt-6 grid max-w-xl gap-4 rounded-xl bg-fundo p-4 sm:p-5">
      {prazos.map(([nome, prazo, meses]) => (
        <div key={nome} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
          <dt className="text-wrap">{nome}</dt>
          <dd className="font-bold whitespace-nowrap">{prazo}</dd>
          <dd className="col-span-2 h-2 rounded-full bg-tinta/10" aria-hidden="true"><i className="block h-full rounded-full bg-marca" style={{ width: `${(meses / 12) * 100}%` }} /></dd>
        </div>
      ))}
    </dl>
  )
}
