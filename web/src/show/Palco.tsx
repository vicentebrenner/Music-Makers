import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react'
import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { agora } from '../agenda/datas'
import { api, type Musica } from '../api/cliente'
import { Arquivos } from '../componentes/Arquivos'
import { Janela } from '../componentes/Janela'
import { Liga } from '../componentes/Liga'
import { Simbolo } from '../componentes/Logo'
import { Player } from '../componentes/Player'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { tempo } from '../repertorio/tempo'
import { Letra } from './Letra'

const PARTES = ['TOM', 'BATIDA', 'DURACAO', 'LETRA', 'CIFRA', 'PLAYER', 'RELOGIO', 'SEGUIR'] as const
type Parte = (typeof PARTES)[number]

// Sem isto a tela do celular apaga no meio da música
function useTelaAcesa() {
  useEffect(() => {
    let trava: WakeLockSentinel | undefined
    let saiu = false
    const acende = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock?.request('screen').then((nova) => (saiu ? void nova.release() : (trava = nova)), () => {})
    }
    acende()
    // O navegador solta a trava quando a pessoa troca de aplicativo
    document.addEventListener('visibilitychange', acende)
    return () => {
      saiu = true
      document.removeEventListener('visibilitychange', acende)
      void trava?.release()
    }
  }, [])
}

// Cada pessoa esconde o que não usa. A escolha fica na conta; na demonstração, só na tela
function useEscondidos() {
  const { usuario, atualiza } = useSessao()
  const [escondidos, setEscondidos] = useState(() => (usuario?.palcoEscondido || '').split(',').filter(Boolean) as Parte[])
  const muda = (parte: Parte, mostra: boolean) => {
    const novos = mostra ? escondidos.filter((p) => p !== parte) : [...escondidos, parte]
    setEscondidos(novos)
    if (!usuario?.demonstracao) api('PUT', '/conta/preferencias', { palcoEscondido: novos.join() }).then(atualiza, () => {})
  }
  return [(parte: Parte) => !escondidos.includes(parte), muda] as const
}

// Conta do começo do show, mesmo depois da meia-noite, ou de quando o palco abriu, se não for a hora
function Relogio({ inicio, fim }: { inicio: string; fim: string }) {
  const { t } = usePreferencias()
  const [desde] = useState(() => (inicio <= agora() && (agora() < fim || inicio.slice(0, 10) === agora().slice(0, 10)) ? Date.parse(`${inicio}-03:00`) : Date.now()))
  const [passou, setPassou] = useState(() => Date.now() - desde)
  useEffect(() => {
    const relogio = setInterval(() => setPassou(Date.now() - desde), 1000)
    return () => clearInterval(relogio)
  }, [desde])
  return <span className="text-xl font-bold tabular-nums" role="timer" aria-label={t.palco.partes.RELOGIO}>{tempo(Math.max(0, Math.floor(passou / 1000)))}</span>
}

export function Palco({ musicas, inicio, fim, aoFechar }: { musicas: Musica[]; inicio: string; fim: string; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const janela = useRef<HTMLDialogElement>(null)
  const toque = useRef([0, 0])
  const [posicao, setPosicao] = useState(0)
  const [editando, setEditando] = useState(false)
  const [mostra, muda] = useEscondidos()
  useTelaAcesa()
  useEffect(() => {
    if (!janela.current!.open) janela.current!.showModal()
    // Com o foco em um botão, o espaço do pedal apertaria ele
    janela.current!.focus()
  }, [])

  const atual = musicas[Math.min(posicao, musicas.length - 1)]
  const seguinte = musicas[posicao + 1]
  const anda = (passo: number) => setPosicao(Math.max(0, Math.min(musicas.length - 1, posicao + passo)))
  // O pedal Bluetooth desce a letra e, no fim dela, passa a música
  const pedal = (passo: number) => {
    const letra = janela.current!.querySelector('[role=region]')
    const resta = !letra ? 0 : passo > 0 ? letra.scrollHeight - letra.clientHeight - letra.scrollTop : letra.scrollTop
    if (resta > 1) letra!.scrollBy({ top: passo * letra!.clientHeight * 0.85 })
    else anda(passo)
  }
  const audio = atual.arquivos?.find((a) => a.tipo === 'AUDIO')
  const papeis = atual.arquivos?.filter((a) => a.tipo !== 'AUDIO') ?? []
  // Mexer na barra de tempo não pode trocar de música
  const naBarra = (e: SyntheticEvent) => editando || (e.target as HTMLElement).matches('input')

  const dados: [Parte, string, string | number | null | 0][] = [['TOM', t.repertorio.tom, atual.tom], ['BATIDA', t.repertorio.batida, atual.bpm], ['DURACAO', t.repertorio.duracao, atual.duracao && tempo(atual.duracao)]]
  const letra = mostra('LETRA') && atual.letra
  const estiloSeta = 'flex h-[clamp(52px,10vh,64px)] flex-1 items-center justify-center gap-2 rounded-xl bg-aba text-xl font-bold transition-opacity disabled:opacity-25'

  const musica = (
    <>
      <h2 className={`max-w-full ${letra ? 'text-[clamp(1.75rem,6vw,3rem)]' : 'text-[clamp(2.25rem,min(11vw,20vh),7.5rem)]'} break-words hyphens-auto`} aria-live="polite">{atual.nome}</h2>
      <dl className="flex flex-wrap items-end gap-x-10 gap-y-3 empty:hidden">
        {dados.filter(([parte, , valor]) => valor && mostra(parte)).map(([parte, nome, valor]) => (
          <div key={parte}>
            <dt className="text-lg text-suave">{nome}</dt>
            <dd className="flex items-center gap-3 text-[clamp(1.5rem,min(5vw,9vh),3rem)] leading-tight font-extrabold tabular-nums">
              {parte === 'BATIDA' && <i className="batida size-4 rounded-full bg-entrada" style={{ animationDuration: `${60 / Number(valor)}s` }} />} {valor}
            </dd>
          </div>
        ))}
      </dl>
      {audio && mostra('PLAYER') && <Player key={audio.id} completo arquivo={audio} nome={atual.nome} className="size-16 bg-destaque text-destaque-tinta" />}
    </>
  )
  const arquivos = papeis.length > 0 && mostra('CIFRA') && <div className="[&_li]:rounded-full [&_li]:!bg-aba [&_li]:!text-lg"><Arquivos arquivos={papeis} /></div>

  return (
    <dialog
      ref={janela}
      aria-label={t.show.palco}
      data-tema="escuro"
      onClose={(e) => e.target === e.currentTarget && aoFechar()}
      onKeyDown={(e) => {
        if (naBarra(e)) return
        if (e.key === 'ArrowRight') anda(1)
        if (e.key === 'ArrowLeft') anda(-1)
        const passo = ['PageDown', 'ArrowDown'].includes(e.key) || (e.key === ' ' && !(e.target as HTMLElement).closest('button, a')) ? 1 : ['PageUp', 'ArrowUp'].includes(e.key) ? -1 : 0
        if (!passo) return
        e.preventDefault()
        pedal(passo)
      }}
      onTouchStart={(e) => { toque.current = naBarra(e) ? [NaN, NaN] : [e.touches[0].clientX, e.touches[0].clientY] }}
      onTouchEnd={(e) => {
        const andou = e.changedTouches[0].clientX - toque.current[0]
        const desceu = e.changedTouches[0].clientY - toque.current[1]
        // Rolar a letra não troca de música
        if (Math.abs(andou) > Math.max(70, Math.abs(desceu) * 2)) anda(andou < 0 ? 1 : -1)
      }}
      tabIndex={-1}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-black text-tinta outline-none"
    >
      <div className={`flex flex-col ${letra ? 'h-full' : 'min-h-full'} gap-[min(1.5rem,3vh)] p-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8`}>
        <div className="flex items-center gap-3">
          <Simbolo className="size-8" />
          <span className="text-[15px] font-bold text-suave max-sm:hidden">Music Makers</span>
          <b className="text-lg text-suave tabular-nums">{posicao + 1} {t.agenda.de} {musicas.length}</b>
          <span className="mx-auto">{mostra('RELOGIO') && <Relogio inicio={inicio} fim={fim} />}</span>
          <button className="inline-flex min-h-12 items-center gap-2 rounded-lg px-3 font-bold text-suave" aria-label={t.palco.editar} onClick={() => setEditando(true)}><SlidersHorizontal size={20} /> <span className="max-sm:hidden">{t.palco.editar}</span></button>
          <button className="-mr-2 grid size-14 shrink-0 place-items-center" aria-label={t.show.sairDoPalco} title={t.show.sairDoPalco} onClick={() => janela.current?.close()}><X size={34} /></button>
        </div>
        {letra
          ? <Letra key={`${atual.id}-${posicao}`} musicaId={atual.id} texto={letra} duracao={atual.duracao} topo={<div className="grid grid-cols-1 justify-items-start gap-4 lg:auto-cols-max lg:grid-flow-col lg:grid-cols-none lg:items-center lg:gap-12">{musica}</div>}>{arquivos}</Letra>
          : <div key={`${atual.id}-${posicao}`} className="surge my-auto grid grid-cols-1 justify-items-start gap-[min(1.75rem,3vh)]">{musica}{arquivos}</div>}
        <div className="lg:flex lg:items-center lg:gap-6">
          {mostra('SEGUIR') && <p className="mb-[min(1rem,2vh)] truncate text-xl text-suave lg:mb-0 lg:w-1/3">{seguinte ? <>{t.show.aSeguir} <b className="text-tinta">{seguinte.nome}</b></> : t.show.ultima}</p>}
          <div className="flex flex-1 gap-3">
            <button className={estiloSeta} aria-label={t.show.anterior} disabled={posicao === 0} onClick={() => anda(-1)}><ChevronLeft size={28} /> {t.palco.anterior}</button>
            <button className={estiloSeta} aria-label={t.show.proxima} disabled={!seguinte} onClick={() => anda(1)}>{t.palco.proxima} <ChevronRight size={28} /></button>
          </div>
        </div>
      </div>
      {editando && (
        <Janela titulo={t.palco.oQueMostrar} aoFechar={() => setEditando(false)}>
          {PARTES.map((parte) => <Liga key={parte} rotulo={t.palco.partes[parte]} ligado={mostra(parte)} aoMudar={(ligado) => muda(parte, ligado)} />)}
        </Janela>
      )}
    </dialog>
  )
}
