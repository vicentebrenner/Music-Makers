import { Smartphone } from 'lucide-react'
import { Liga } from '../componentes/Liga'
import { usePreferencias } from '../preferencias/contexto'
import { suporta } from './push'
import { useNotificacoes } from './useNotificacoes'

// A chave deste aparelho, nas configurações
export function Notificacoes() {
  const { t } = usePreferencias()
  const { ligada, erro, liga, desliga } = useNotificacoes()
  return (
    <div className="px-5 py-2">
      {suporta()
        ? <Liga Icone={Smartphone} rotulo={t.config.noAparelho} ligado={Boolean(ligada)} aoMudar={(nova) => void (nova ? liga() : desliga())} />
        : <p className="flex min-h-13 items-center gap-4 font-semibold"><Smartphone size={20} /> {t.config.noAparelho}</p>}
      <p className="pb-1 pl-9 text-[15px] text-wrap text-suave">{suporta() ? t.config.notificacoesTexto : t.config.notificacoesSemSuporte}</p>
      {erro && <p role="alert" className="pb-1 pl-9 text-[15px] text-erro-tinta">{erro}</p>}
    </div>
  )
}

// Uma linha em cima dos avisos, até a pessoa responder
export function OferecaNotificacoes({ aoFechar }: { aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { erro, liga } = useNotificacoes()
  return (
    <div className="mb-3 rounded-xl bg-aba py-1 pr-1 pl-3 text-[15px]">
      <div className="flex flex-wrap items-center justify-end">
        <span className="mr-auto py-1 font-semibold">{t.config.notificacoes}</span>
        <button className="min-h-11 rounded-lg px-3 font-bold hover:underline" onClick={() => void liga().then((deu) => deu && aoFechar())}>{t.config.ligar}</button>
        <button className="min-h-11 rounded-lg px-3 text-suave hover:underline" onClick={aoFechar}>{t.config.agoraNao}</button>
      </div>
      {erro && <p role="alert" className="pr-2 pb-2 text-wrap text-erro-tinta">{erro}</p>}
    </div>
  )
}
