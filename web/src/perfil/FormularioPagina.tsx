import { ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import { api, type PaginaDaBanda } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { CampoVideos } from '../componentes/CampoVideos'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario, Marca, Texto } from '../componentes/Formulario'
import { usePreferencias } from '../preferencias/contexto'

const sugere = (nome: string) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)

export function FormularioPagina({ bandaId, aoSalvar }: { bandaId: number; aoSalvar: () => void }) {
  const { t } = usePreferencias()
  const { dados } = useBusca<PaginaDaBanda>(`/bandas/${bandaId}`)
  if (!dados) return null
  return (
    <>
      <Formulario
        botao={t.config.salvar}
        enviar={async ({ publica, ...campos }) => {
          await api('PUT', `/bandas/${bandaId}`, { ...campos, publica: Boolean(publica) })
          aoSalvar()
        }}
      >
        <Marca rotulo={t.pagina.ligada} name="publica" defaultChecked={dados.publica} />
        <Campo
          rotulo={t.pagina.endereco}
          dica={`${location.host}/b/...`}
          name="endereco"
          autoCapitalize="none"
          minLength={3}
          maxLength={30}
          defaultValue={dados.endereco ?? sugere(dados.nome)}
        />
        <Texto rotulo={t.pagina.descricao} name="descricao" rows={4} maxLength={3000} defaultValue={dados.descricao ?? ''} />
        <CampoVideos name="videos" inicial={dados.videos} />
      </Formulario>
      {dados.endereco && <Link className={`${estiloLeve} mt-3 w-full bg-aba`} to={`/b/${dados.endereco}`}><ExternalLink size={18} /> {t.perfil.verPagina}</Link>}
    </>
  )
}
