import { ExternalLink, Pencil } from 'lucide-react'
import type { Musica } from '../api/cliente'
import { Anexos, Arquivos } from '../componentes/Arquivos'
import { estiloLeve } from '../componentes/estilos'
import { Janela } from '../componentes/Janela'
import { Player } from '../componentes/Player'
import { usePreferencias } from '../preferencias/contexto'
import { Versos } from '../show/Versos'
import { Capa } from './Capa'
import { detalhes } from './tempo'

// Tudo de uma música: dados, áudio, arquivos e letra. Sem "aoEditar" é só para ver
export function Ficha({ musica, aoEditar, aoFechar }: { musica: Musica; aoEditar?: () => void; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const audio = musica.arquivos?.find((a) => a.tipo === 'AUDIO')
  return (
    <Janela titulo={musica.nome} aoFechar={aoFechar}>
      <div className="grid grid-cols-1 gap-5">
        <div className="flex items-center gap-4">
          <Capa capa={musica.capa} nome={musica.nome} className="size-20" />
          <div className="min-w-0">
            {musica.origem && <p className="font-semibold break-words">{musica.origem}</p>}
            <p className="text-suave">{detalhes(musica)}</p>
            <p className="text-[15px] text-suave">{t.repertorio.situacoes[musica.status]}</p>
          </div>
        </div>
        {audio && <Player completo arquivo={audio} nome={musica.nome} className="size-14 bg-destaque text-destaque-tinta" />}
        <div className="flex flex-wrap gap-2 empty:hidden">
          {aoEditar && <button className={`${estiloLeve} bg-aba`} onClick={aoEditar}><Pencil size={18} /> {t.agenda.editar}</button>}
          {aoEditar && <Anexos novo arquivos={[]} dono={musica.id} alvo={musica.nome} />}
          {musica.link && <a className={`${estiloLeve} bg-aba`} href={musica.link} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} /> {t.repertorio.ouvir}</a>}
        </div>
        {!musica.arquivos
          ? <p className="text-suave">{t.show.pecaAcesso}</p>
          : musica.arquivos.length > 0
            ? <div className="rounded-xl bg-aba p-3"><Arquivos arquivos={musica.arquivos} dono={aoEditar && musica.id} /></div>
            : !aoEditar && <p className="text-suave">{t.show.semArquivo}</p>}
        {musica.letra ? <div className="rounded-xl bg-aba p-4 leading-snug break-words"><Versos texto={musica.letra} /></div> : aoEditar && <p className="text-suave">{t.repertorio.semLetra}</p>}
      </div>
    </Janela>
  )
}
