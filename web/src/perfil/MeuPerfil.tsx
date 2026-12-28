import { ExternalLink, Pencil } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, type PerfilMusico } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { BotaoIcone } from '../componentes/BotaoIcone'
import { Carregando } from '../componentes/Carregando'
import { Compartilhar, estiloPequeno } from '../componentes/Compartilhar'
import { Falha } from '../componentes/Falha'
import { Campo, Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Salvo } from '../componentes/Salvo'
import { TrocarFoto } from '../componentes/TrocarFoto'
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
      <Titulo texto={t.perfil.titulo} />
      {falhou && <Falha tentar={recarrega} />}
      {!dados && !falhou && <Carregando />}
      {dados && (
        <>
          <section className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-4 rounded-[28px] bg-aba p-5 sm:p-6">
            <TrocarFoto foto={usuario!.foto} caminho="/fotos/minha" aoMudar={salvou} />
            <div className="flex min-w-0 flex-1 basis-40 items-center gap-1">
              <h2 className="min-w-0 text-3xl break-words">{usuario!.nome}</h2>
              <BotaoIcone nome={t.perfil.mudarNome} Icone={Pencil} aoClicar={() => setNome(true)} />
            </div>
            {dados.username && (
              <div className="flex flex-wrap gap-2">
                <Link className={`${estiloPequeno} bg-fundo`} to={`/m/${dados.username}`}><ExternalLink size={17} /> {t.perfil.verPagina}</Link>
                {dados.publico && <Compartilhar className={`${estiloPequeno} bg-fundo`} titulo={usuario!.nome} caminho={`/m/${dados.username}`} />}
              </div>
            )}
          </section>
          <FormularioMusico completo perfil={dados} botao={t.config.salvar} aoSalvar={salvou} />
        </>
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
