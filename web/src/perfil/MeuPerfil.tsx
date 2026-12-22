import { ExternalLink, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, type PerfilMusico } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { Compartilhar } from '../componentes/Compartilhar'
import { Falha } from '../componentes/Falha'
import { Campo, Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Opcao } from '../componentes/Opcao'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { FormularioMusico } from './FormularioMusico'

export function MeuPerfil() {
  const { t } = usePreferencias()
  const { usuario, atualiza } = useSessao()
  const { dados, falhou, recarrega } = useBusca<PerfilMusico>(`/musicos/usuario/${usuario!.id}`)
  const [salvos, setSalvos] = useState(0)
  const [nome, setNome] = useState(false)
  const salvou = async () => {
    await atualiza()
    await memoria.invalidateQueries()
    setSalvos((n) => n + 1)
  }
  return (
    <>
      <Titulo texto={t.perfil.titulo} descricao={t.config.perfilTexto}>
        {dados?.username && (
          <div className="flex flex-wrap gap-2">
            <Link className="inline-flex min-h-12 items-center gap-2 rounded-full bg-aba px-5 font-bold" to={`/m/${dados.username}`}><ExternalLink size={18} /> {t.perfil.verPagina}</Link>
            {dados.publico && <Compartilhar titulo={usuario!.nome} caminho={`/m/${dados.username}`} />}
          </div>
        )}
      </Titulo>
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando />}
      {dados && (
        <div className="lg:[&>form>button]:w-72">
          <div className="mb-3"><Opcao Icone={UserRound} nome={usuario!.nome} texto={t.perfil.mudarNome} aoClicar={() => setNome(true)} /></div>
          <FormularioMusico
            completo
            perfil={dados}
            botao={t.config.salvar}
            aoSalvar={salvou}
          />
        </div>
      )}
      {nome && (
        <Janela titulo={t.perfil.mudarNome} aoFechar={() => setNome(false)}>
          <Formulario
            botao={t.config.salvar}
            enviar={async (campos) => {
              await api('PUT', '/conta/preferencias', campos)
              await salvou()
              setNome(false)
            }}
          >
            <Campo rotulo={t.conta.nome} name="nome" autoComplete="name" defaultValue={usuario!.nome} maxLength={255} />
          </Formulario>
        </Janela>
      )}
      <Salvo vezes={salvos} />
    </>
  )
}
