import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Musica } from '../api/cliente'
import { Arquivos } from '../componentes/Arquivos'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { usePreferencias } from '../preferencias/contexto'
import { tempo } from '../repertorio/tempo'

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

export function Palco({ musicas, aoFechar }: { musicas: Musica[]; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const janela = useRef<HTMLDialogElement>(null)
  const toque = useRef(0)
  const [posicao, setPosicao] = useState(0)
  useTelaAcesa()
  useEffect(() => {
    if (!janela.current!.open) janela.current!.showModal()
  }, [])

  const atual = musicas[Math.min(posicao, musicas.length - 1)]
  const seguinte = musicas[posicao + 1]
  const anda = (passo: number) => setPosicao(Math.max(0, Math.min(musicas.length - 1, posicao + passo)))
  const estiloSeta = 'grid h-[clamp(52px,14vh,80px)] flex-1 place-items-center rounded-[28px] bg-aba transition-opacity disabled:opacity-25'

  return (
    <dialog
      ref={janela}
      aria-label={t.show.palco}
      data-tema="escuro"
      onClose={aoFechar}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') anda(1)
        if (e.key === 'ArrowLeft') anda(-1)
      }}
      onTouchStart={(e) => { toque.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        const andou = e.changedTouches[0].clientX - toque.current
        if (Math.abs(andou) > 70) anda(andou < 0 ? 1 : -1)
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-black text-tinta"
    >
      <div className="flex min-h-full flex-col gap-[min(1.5rem,3vh)] p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="flex items-center justify-between gap-4 text-suave">
          <b className="text-xl tabular-nums">{posicao + 1} {t.agenda.de} {musicas.length}</b>
          <BotaoIcone nome={t.show.sairDoPalco} Icone={X} className="!size-14 bg-aba text-tinta" aoClicar={() => janela.current?.close()} />
        </div>
        <div key={atual.id} className="surge my-auto grid justify-items-start gap-[min(1.5rem,3vh)]">
          <h2 className="text-[clamp(2.5rem,min(13vw,24vh),9rem)] break-words hyphens-auto" aria-live="polite">{atual.nome}</h2>
          <ul className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[clamp(1.5rem,min(5vw,9vh),3rem)] font-bold">
            {atual.tom && <li className="rounded-3xl bg-destaque px-5 py-1 text-destaque-tinta">{atual.tom}</li>}
            {atual.bpm && (
              <li className="flex items-center gap-3">
                <i className="batida size-5 rounded-full bg-entrada" style={{ animationDuration: `${60 / atual.bpm}s` }} /> {atual.bpm} BPM
              </li>
            )}
            {atual.duracao && <li className="text-suave tabular-nums">{tempo(atual.duracao)}</li>}
          </ul>
          {atual.arquivos && atual.arquivos.length > 0 && <div className="[&_li]:rounded-full [&_li]:!bg-aba [&_li]:!text-lg"><Arquivos arquivos={atual.arquivos} /></div>}
        </div>
        <div>
          <p className="mb-[min(1rem,2vh)] truncate text-xl text-suave">{seguinte ? <>{t.show.aSeguir} <b className="text-tinta">{seguinte.nome}</b></> : t.show.ultima}</p>
          <div className="flex gap-3">
            <button className={estiloSeta} aria-label={t.show.anterior} title={t.show.anterior} disabled={posicao === 0} onClick={() => anda(-1)}><ChevronLeft size={40} /></button>
            <button className={estiloSeta} aria-label={t.show.proxima} title={t.show.proxima} disabled={!seguinte} onClick={() => anda(1)}><ChevronRight size={40} /></button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
