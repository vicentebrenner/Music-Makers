import { MapPin, Plus } from 'lucide-react'
import { useState } from 'react'
import { chave, diaDe, diaPorExtenso, diasDoMes, hora, nomeDoEvento, somaDias } from '../agenda/datas'
import { cores } from '../agenda/estilos'
import { Mes } from '../agenda/Mes'
import type { Evento, Resposta } from '../api/cliente'
import { estiloLeve } from '../componentes/estilos'
import { Foto } from '../componentes/Foto'
import { usePreferencias } from '../preferencias/contexto'

const banda = ['Lia', 'Teo', 'Nina', 'Caio', 'Bia']
const primeiroDia = (dia: string) => new Date(Number(dia.slice(0, 4)), Number(dia.slice(5, 7)) - 1, 1)

const marca = (id: number, dia: string, tipo: Evento['tipo'], das: string, ate: string, local: string, confirmados: number): Evento => ({
  id, tipo, local, confirmados, bandaId: 0, titulo: null, descricao: null, inicio: `${dia}T${das}:00`, fim: `${dia}T${ate}:00`, musicas: 0, repete: false, publico: false, minhaResposta: null, pessoas: [], cobradoHoje: false, chegada: null, passagem: null, versao: 0,
})

// O calendário é o mesmo do app; aqui os compromissos ficam só na memória
export function Agenda() {
  const { t, idioma } = usePreferencias()
  const [hoje] = useState(() => chave(new Date()))
  const daqui = (dias: number) => chave(somaDias(new Date(`${hoje}T12:00`), dias))
  const [eventos, setEventos] = useState(() => [
    marca(1, daqui(2), 'ENSAIO', '19:30', '22:00', 'Estúdio Garagem', 4),
    marca(2, daqui(5), 'SHOW', '21:00', '23:30', 'Clube Harmonia', 3),
    marca(3, daqui(9), 'ENSAIO', '19:30', '22:00', 'Estúdio Garagem', 2),
    marca(4, daqui(16), 'SHOW', '22:00', '23:59', 'Salão União', 1),
  ])
  const [escolhido, setEscolhido] = useState(() => daqui(5))
  const [mes, setMes] = useState(() => primeiroDia(escolhido))
  const evento = eventos.find((e) => diaDe(e.inicio) === escolhido)
  const muda = (id: number, novo: Partial<Evento>) => setEventos((todos) => todos.map((e) => (e.id === id ? { ...e, ...novo } : e)))
  const vao = evento ? evento.confirmados + (evento.minhaResposta === 'VOU' ? 1 : 0) : 0

  return (
    <>
      <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <Mes
          mes={mes}
          dias={diasDoMes(mes)}
          hoje={hoje}
          escolhido={escolhido}
          eventos={eventos}
          aoEscolher={setEscolhido}
          aoMudar={(passo) => {
            setMes(passo ? new Date(mes.getFullYear(), mes.getMonth() + passo, 1) : primeiroDia(hoje))
            if (!passo) setEscolhido(hoje)
          }}
          aoSoltar={(id, dia) => {
            const movido = eventos.find((e) => e.id === id)
            if (!movido) return
            muda(id, { inicio: dia + movido.inicio.slice(10), fim: dia + movido.fim.slice(10) })
            setEscolhido(dia)
          }}
        />
      </div>
      <div className="min-h-64 rounded-xl lg:self-start bg-fundo p-5 text-left text-tinta sm:p-6">
        <p className="font-bold text-suave">{diaPorExtenso(escolhido, idioma)}</p>
        {evento ? (
          <div
            key={evento.id}
            className="surge"
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text', String(evento.id))}
          >
            <h3 className="mt-2 flex items-center gap-3 text-3xl font-extrabold tracking-tight"><i className={`size-3.5 rounded-full ${cores[evento.tipo]}`} /> {nomeDoEvento(evento, t)}</h3>
            <p className="mt-2 flex flex-wrap items-center gap-x-2">{hora(evento.inicio, idioma)} <MapPin size={17} className="text-suave" /> {evento.local}</p>
            <div role="group" aria-label={t.agenda.responda} className="mt-5 flex rounded-lg bg-aba p-1">
              {(['VOU', 'TALVEZ', 'NAO_VOU'] satisfies Resposta[]).map((r) => (
                <button
                  key={r}
                  aria-pressed={evento.minhaResposta === r}
                  className="min-h-11 flex-1 rounded-lg px-2 font-bold whitespace-nowrap transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
                  onClick={() => muda(evento.id, { minhaResposta: r })}
                >
                  {t.agenda.respostas[r]}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3" aria-live="polite">
              <span className="flex -space-x-2">{banda.slice(0, vao).map((nome) => <Foto key={nome} className="size-9 border-2 border-fundo" />)}</span>
              {vao} {t.agenda.de} {banda.length} {t.agenda.confirmados}
            </div>
          </div>
        ) : (
          <div key={escolhido} className="surge mt-3 grid justify-items-start gap-4">
            <p>{t.agenda.vazio}</p>
            <button className={`${estiloLeve} bg-aba`} onClick={() => setEventos([...eventos, marca(Math.max(...eventos.map((e) => e.id)) + 1, escolhido, 'ENSAIO', '19:30', '22:00', 'Estúdio Garagem', 0)])}>
              <Plus size={18} /> {t.inicio.marcarEnsaio}
            </button>
          </div>
        )}
      </div>
    </>
  )
}
