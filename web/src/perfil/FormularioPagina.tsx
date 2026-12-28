import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { api, type PaginaDaBanda } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { CampoEndereco } from '../componentes/CampoEndereco'
import { CampoVideos } from '../componentes/CampoVideos'
import { estiloLeve } from '../componentes/estilos'
import { Formulario, Texto } from '../componentes/Formulario'
import { Liga } from '../componentes/Liga'
import { usePreferencias } from '../preferencias/contexto'

const sugere = (nome: string) => nome.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)

type Props = { bandaId: number; aoSalvar: () => void }

export function FormularioPagina(props: Props) {
  const { dados } = useBusca<PaginaDaBanda>(`/bandas/${props.bandaId}`)
  return dados && <Campos {...props} dados={dados} />
}

function Campos({ bandaId, aoSalvar, dados }: Props & { dados: PaginaDaBanda }) {
  const { t } = usePreferencias()
  const [publica, setPublica] = useState(dados.publica)
  return (
    <>
      <Formulario
        botao={t.config.salvar}
        enviar={async ({ publica, ...campos }) => {
          await api('PUT', `/bandas/${bandaId}`, { ...campos, publica: Boolean(publica) })
          aoSalvar()
        }}
      >
        <div className="rounded-3xl bg-aba px-4 py-2">
          <Liga rotulo={t.publico.pagina} name="publica" ligado={publica} aoMudar={setPublica} />
          <p className="mb-2 text-[15px] text-wrap text-suave">{t.pagina.quemVe}</p>
        </div>
        <CampoEndereco rotulo={t.pagina.endereco} name="endereco" raiz="/b/" required={publica} inicial={dados.endereco ?? sugere(dados.nome)} />
        <Texto rotulo={t.pagina.descricao} name="descricao" rows={4} maxLength={3000} conta defaultValue={dados.descricao ?? ''} />
        <CampoVideos name="videos" inicial={dados.videos} />
      </Formulario>
      {dados.endereco && <Link className={`${estiloLeve} mt-3 w-full bg-aba`} to={`/b/${dados.endereco}`}><ExternalLink size={18} /> {t.perfil.verPagina}</Link>}
    </>
  )
}
