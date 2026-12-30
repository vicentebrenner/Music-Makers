import type { ReactNode } from 'react'
import { api, type Banda, type PaginaDaBanda } from '../api/cliente'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { CampoEndereco } from '../componentes/CampoEndereco'
import { CampoVideos } from '../componentes/CampoVideos'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { contato } from '../componentes/mascaras'
import { usePreferencias } from '../preferencias/contexto'
import type { Passos } from '../conta/usePassos'
import { Cores } from './Cores'
import { Estilos } from './Estilos'

// Com passos, uma pergunta por vez: nome, estilo, cidade e o que vier em children
type Props = { passos?: Passos; children?: ReactNode; duas?: boolean; banda?: Banda; pagina?: PaginaDaBanda; botao: string; aoSalvar: (id: number) => Promise<void> | void }

export function FormularioBanda({ passos, children, duas, banda, pagina, botao, aoSalvar }: Props) {
  const { t } = usePreferencias()
  const falta = passos && passos.atual < passos.total - 1
  return (
    <Formulario
      duas={duas}
      botao={falta ? t.termos.continuar : botao}
      enviar={async (dados) => {
        if (falta) return passos.segue()
        const { id } = await (banda ? api<Banda>('PUT', `/bandas/${banda.id}`, dados) : api<Banda>('POST', '/bandas', dados))
        await aoSalvar(id)
      }}
    >
      <div {...passos?.parte(0)}><Campo rotulo={t.perfil.nomeBanda} name="nome" defaultValue={banda?.nome} maxLength={255} /></div>
      <div {...passos?.parte(1)} className={passos && '[&_legend]:sr-only'}><Estilos obrigatorio name="generoMusical" inicial={banda?.generoMusical} maximo={100} /></div>
      <div {...passos?.parte(2)}><CidadeEstado cidade={banda?.cidade} estado={banda?.estado} /></div>
      {children && <div {...passos?.parte(3)}>{children}</div>}
      {/* Banda nova começa só com o básico */}
      {banda && <Campo rotulo={t.perfil.contato} dica={t.perfil.dicaContato} name="contato" mascara={contato} defaultValue={banda.contato ?? ''} maxLength={255} required={false} />}
      {banda && pagina && (
        <>
          <Texto rotulo={t.pagina.descricao} name="descricao" rows={4} maxLength={3000} conta defaultValue={pagina.descricao ?? ''} />
          <CampoVideos name="videos" inicial={pagina.videos} />
          {pagina.endereco && <CampoEndereco rotulo={t.pagina.endereco} name="endereco" raiz="/b/" required={pagina.publica} inicial={pagina.endereco} />}
          <div className="md:col-span-2"><Cores padrao="" rotulo={t.perfil.cor} inicial={banda.cor} nome={banda.nome} foto={banda.foto} estilo={banda.generoMusical} /></div>
        </>
      )}
    </Formulario>
  )
}
