import { Globe, History, LogOut, Pencil, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, ErroApi } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { Excluir } from '../componentes/Excluir'
import { Campo, Formulario } from '../componentes/Formulario'
import { Inicial } from '../componentes/Inicial'
import { Janela } from '../componentes/Janela'
import { Opcao } from '../componentes/Opcao'
import { Salvo } from '../componentes/Salvo'
import { TrocarFoto } from '../componentes/TrocarFoto'
import { Titulo } from '../componentes/Titulo'
import { Vazio } from '../componentes/Vazio'
import { useSessao } from '../conta/contexto'
import { Membros } from '../membros/Membros'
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
        <Titulo texto={t.config.banda} descricao={t.membros.sobre} />
        <Vazio Icone={Users} texto={t.painel.semBanda} />
      </>
    )
  }
  const { banda, gestor } = atual
  const salvou = () => {
    void memoria.invalidateQueries()
    setSalvos((n) => n + 1)
    fecha()
  }

  return (
    <>
      <Titulo texto={t.config.banda} descricao={t.membros.sobre} />
      <div className="grid grid-cols-1 items-start gap-x-6 gap-y-10 lg:grid-cols-[1fr_340px]">
        <Membros />
        <div className="grid grid-cols-1 gap-3">
          <section className="rounded-[28px] bg-(--s2) p-6 text-(--i2)">
            {gestor ? (
              <TrocarFoto nome={banda.nome} foto={banda.foto} caminho={`/fotos/banda/${banda.id}`} aoMudar={salvou} className="bg-white/15" />
            ) : (
              <Inicial nome={banda.nome} foto={banda.foto} className="size-20 text-4xl" />
            )}
            <h2 className="mt-5 text-3xl break-words">{banda.nome}</h2>
            <p className="mt-3 break-words opacity-80">{[banda.generoMusical, lugar(banda)].filter(Boolean).join(' · ')}</p>
            {banda.contato && <p className="mt-1 break-words opacity-80">{banda.contato}</p>}
          </section>
          {gestor && <Opcao Icone={Pencil} nome={t.membros.dados} texto={t.membros.dadosTexto} aoClicar={() => setJanela('dados')} />}
          {gestor && <Opcao Icone={Globe} nome={t.pagina.titulo} texto={t.pagina.resumo} aoClicar={() => setJanela('pagina')} />}
          {gestor && <Opcao Icone={History} nome={t.historico.titulo} texto={t.historico.resumo} para="/historico" />}
          <Opcao Icone={LogOut} nome={t.membros.sair} aoClicar={() => setJanela('sair')} />
          {gestor && <Opcao perigo Icone={Trash2} nome={t.config.excluirBanda} aoClicar={() => setJanela('excluir')} />}
        </div>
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
      {janela === 'sair' && (
        <Excluir
          nome={t.membros.sair}
          texto={`${banda.nome}: ${t.membros.sairTexto}`}
          botao={t.membros.sair}
          caminho={`/bandas/${banda.id}/saida`}
          aoFechar={fecha}
          depois={() => {
            void atualiza()
            void vai('/painel')
          }}
        />
      )}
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
