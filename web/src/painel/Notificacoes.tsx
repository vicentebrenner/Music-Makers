import { Smartphone } from 'lucide-react'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Janela } from '../componentes/Janela'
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

// Abre sozinha uma vez por aparelho, no primeiro toque no sininho
export function OferecaNotificacoes({ aoFechar }: { aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { erro, liga } = useNotificacoes()
  return (
    <Janela titulo={t.config.notificacoes} aoFechar={aoFechar}>
      <p className="mb-5 text-wrap">{t.config.notificacoesTexto}</p>
      {erro && <p role="alert" className="mb-4 text-erro-tinta">{erro}</p>}
      <div className="flex flex-wrap gap-2">
        <button className={estiloBotao} onClick={() => void liga().then((deu) => deu && aoFechar())}>{t.config.ligar}</button>
        <button className={`${estiloLeve} min-h-12 bg-aba`} onClick={aoFechar}>{t.config.agoraNao}</button>
      </div>
    </Janela>
  )
}
