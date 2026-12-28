import { Globe, History, LogOut, MapPin, Music2, Pencil, Phone, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, ErroApi } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { Janela } from '../componentes/Janela'
import { Opcao } from '../componentes/Opcao'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { TrocarFoto } from '../componentes/TrocarFoto'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { Membros } from '../membros/Membros'
import { Sair } from '../membros/Sair'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { FormularioPagina } from '../perfil/FormularioPagina'
import { lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { useBanda } from './contexto'

export function Banda() {
  const { t } = usePreferencias()
  const { banda: atual } = useBanda()
  const { atualiza } = useSessao()
  const vai = useNavigate()
  const [janela, setJanela] = useState<'dados' | 'pagina' | 'sair' | 'excluir'>()
  const [salvos, setSalvos] = useState(0)
  const fecha = () => setJanela(undefined)
  if (!atual) {
    return (
      <>
        <Titulo texto={t.config.banda} />
        <Vazio Icone={Users} texto={t.painel.semBanda} />
      </>
    )
  }
  const { banda, gestor, dono } = atual
  const salvou = () => {
    void memoria.invalidateQueries()
    setSalvos((n) => n + 1)
    fecha()
  }

  return (
    <>
      <Titulo texto={t.config.banda} />
      <section className={`${gestor ? 'mb-3' : 'mb-10'} flex flex-wrap items-center gap-x-6 gap-y-5 rounded-[32px] bg-aba p-5 sm:p-6`}>
        {gestor ? <TrocarFoto banda foto={banda.foto} caminho={`/fotos/banda/${banda.id}`} aoMudar={salvou} className="size-24 sm:size-32" /> : <Foto banda foto={banda.foto} className="size-24 sm:size-32" />}
        <h2 className="min-w-0 flex-1 basis-40 text-[clamp(1.75rem,4vw,3rem)] break-words">{banda.nome}</h2>
        <div className="basis-full">
          <Informacoes className="max-sm:grid-cols-1 sm:grid-cols-3" itens={[[Music2, t.perfil.estilo, banda.generoMusical], [MapPin, t.perfil.cidade, lugar(banda)], [Phone, t.historico.campos.contato, banda.contato]]} />
        </div>
      </section>
      {gestor && (
        <div className="mb-10 grid grid-cols-1 gap-3 md:grid-cols-3">
          <Opcao Icone={Pencil} nome={t.membros.dados} aoClicar={() => setJanela('dados')} />
          <Opcao Icone={Globe} nome={t.pagina.titulo} aoClicar={() => setJanela('pagina')} />
          <Opcao Icone={History} nome={t.historico.titulo} para="/historico" />
        </div>
      )}
      <Membros />
      <div className="mt-14 flex flex-wrap gap-2 border-t-2 border-aba pt-6">
        <button className={`${estiloLeve} bg-aba`} onClick={() => setJanela('sair')}><LogOut size={18} /> {t.membros.sair}</button>
        {dono && <button className={`${estiloLeve} text-erro-tinta`} onClick={() => setJanela('excluir')}><Trash2 size={18} /> {t.config.excluirBanda}</button>}
      </div>

      {janela === 'dados' && (
        <Janela titulo={t.membros.dados} aoFechar={fecha}>
          <FormularioBanda banda={banda} botao={t.config.salvar} aoSalvar={salvou} />
        </Janela>
      )}
      {janela === 'pagina' && (
        <Janela titulo={t.pagina.titulo} aoFechar={fecha}>
          <p className="mb-5 text-wrap text-suave">{t.pagina.texto}</p>
          <FormularioPagina bandaId={banda.id} aoSalvar={salvou} />
        </Janela>
      )}
      {janela === 'sair' && <Sair aoFechar={fecha} aoExcluir={() => setJanela('excluir')} />}
      {janela === 'excluir' && (
        <Janela titulo={t.config.excluirBanda} aoFechar={fecha}>
          <p className="mb-5 text-wrap">{t.config.excluirBandaTexto}</p>
          <Formulario
            perigo
            botao={t.config.excluirDeVez}
            enviar={async ({ confirmacao }) => {
              if (confirmacao.trim() !== banda.nome) throw new ErroApi(0, t.config.nomeDiferente)
              await api('DELETE', `/bandas/${banda.id}`)
              await atualiza()
              await memoria.invalidateQueries()
              void vai('/painel')
            }}
          >
            <Campo rotulo={t.config.digiteNome} name="confirmacao" autoComplete="off" />
          </Formulario>
        </Janela>
      )}
      <Salvo vezes={salvos} />
    </>
  )
}
