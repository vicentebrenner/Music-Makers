import { History, LogOut, MapPin, Music2, Pencil, Phone, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, ErroApi, tenta, type PaginaDaBanda } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Carregando } from '../componentes/Carregando'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Foto } from '../componentes/Foto'
import { Informacoes } from '../componentes/Informacoes'
import { Janela } from '../componentes/Janela'
import { PaginaPublica } from '../componentes/PaginaPublica'
import { Salvo } from '../componentes/Salvo'
import { Titulo } from '../componentes/Titulo'
import { TrocarFoto } from '../componentes/TrocarFoto'
import { useSessao } from '../conta/contexto'
import { Membros } from '../membros/Membros'
import { Sair } from '../membros/Sair'
import { FormularioBanda } from '../perfil/FormularioBanda'
import { lugar } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { useBanda } from './contexto'
import { SemBanda } from './SemBanda'

const sugere = (nome: string) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)

export function Banda() {
  const { t } = usePreferencias()
  const { banda: atual, escolhe } = useBanda()
  const { atualiza } = useSessao()
  const vai = useNavigate()
  const [janela, setJanela] = useState<'editar' | 'sair' | 'excluir'>()
  const [salvos, setSalvos] = useState(0)
  const { dados: pagina, falhou: semPagina } = useBusca<PaginaDaBanda>(atual?.gestor ? `/bandas/${atual.banda.id}` : null)
  const fecha = () => setJanela(undefined)
  if (!atual) {
    return (
      <>
        <Titulo texto={t.config.banda} />
        <SemBanda Icone={Users} escolhe={escolhe} />
      </>
    )
  }
  const { banda, gestor, dono } = atual
  const salvou = async () => {
    await memoria.invalidateQueries()
    setSalvos((n) => n + 1)
  }
  // Na primeira vez, o endereço sai do nome. Se já for de outra banda, ganha um número
  const liga = async (publica: boolean) => {
    const caminho = `/bandas/${banda.id}`
    if (!publica || pagina!.endereco) return api('PUT', caminho, { publica })
    const endereco = sugere(banda.nome)
    try {
      if (endereco.length < 3) throw new ErroApi(409, '')
      await api('PUT', caminho, { publica, endereco })
    } catch (e) {
      if (!(e instanceof ErroApi) || e.status !== 409) throw e
      await api('PUT', caminho, { publica, endereco: `${endereco.slice(0, 20) || 'banda'}-${banda.id}` })
    }
  }

  return (
    <>
      <title>{`${banda.nome} | Music Makers`}</title>
      <section className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-5 rounded-xl bg-aba p-5 sm:p-6">
        <Foto foto={banda.foto} className="size-20 sm:size-24" />
        <h1 className="min-w-0 flex-1 basis-44 text-[clamp(1.75rem,3.5vw,3rem)] break-words">{banda.nome}</h1>
        {gestor && (
          <div className="flex flex-wrap gap-2">
            <button className={`${estiloLeve} bg-fundo`} onClick={() => setJanela('editar')}><Pencil size={18} /> {t.membros.editarBanda}</button>
            <Link className={`${estiloLeve} bg-fundo`} to="/historico"><History size={18} /> {t.historico.titulo}</Link>
          </div>
        )}
        <div className="basis-full">
          {/* Traço que não quebra: o telefone não se parte no meio */}
          <Informacoes className="lg:grid-cols-3" itens={[[Music2, t.perfil.estilo, banda.generoMusical], [MapPin, t.perfil.cidade, lugar(banda)], [Phone, t.historico.campos.contato, banda.contato?.replace(/-(?=\d{4}$)/, '\u2011')]]} />
        </div>
        {banda.descricao && <p className="line-clamp-3 max-w-[75ch] basis-full text-wrap break-words whitespace-pre-line text-suave">{banda.descricao}</p>}
      </section>
      {gestor && pagina && (
        <PaginaPublica
          ligada={pagina.publica}
          titulo={banda.nome}
          caminho={pagina.endereco ? `/b/${pagina.endereco}` : undefined}
          quemVe={t.pagina.texto}
          aoMudar={(publica) => tenta(liga(publica).then(salvou))}
        />
      )}
      {gestor && !pagina && !semPagina && <Carregando quantos={1} className="*:!h-41 sm:*:!h-27" />}
      <Membros />
      <div className="mt-12 flex flex-wrap justify-end gap-2 border-t border-linha pt-5">
        <button className={`${estiloLeve} bg-aba`} onClick={() => setJanela('sair')}><LogOut size={18} /> {t.membros.sair}</button>
        {dono && <button className={`${estiloLeve} text-erro-tinta`} onClick={() => setJanela('excluir')}><Trash2 size={18} /> {t.config.excluirBanda}</button>}
      </div>

      {janela === 'editar' && pagina && (
        <Janela larga titulo={t.membros.editarBanda} aoFechar={fecha}>
          <div className="mb-5 flex items-center gap-4">
            <TrocarFoto banda foto={banda.foto} caminho={`/fotos/banda/${banda.id}`} aoMudar={salvou} className="size-20" />
            <p className="text-suave">{banda.foto ? t.foto.trocar : t.foto.colocar}</p>
          </div>
          <FormularioBanda
            duas
            banda={banda}
            pagina={pagina}
            botao={t.config.salvar}
            aoSalvar={async () => {
              await salvou()
              fecha()
            }}
          />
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
