import type { ReactNode } from 'react'
import { api, type Banda } from '../api/cliente'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { Campo, Formulario } from '../componentes/Formulario'
import { contato } from '../componentes/mascaras'
import { usePreferencias } from '../preferencias/contexto'
import type { Passos } from '../conta/usePassos'
import { CorDaBanda } from './CorDaBanda'
import { Estilos } from './Estilos'

// Com passos, uma pergunta por vez: nome, estilo, cidade e o que vier em children
type Props = { passos?: Passos; children?: ReactNode; duas?: boolean; banda?: Banda; botao: string; aoSalvar: (id: number) => Promise<void> | void }

export function FormularioBanda({ passos, children, duas, banda, botao, aoSalvar }: Props) {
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
      {banda && <CorDaBanda inicial={banda.cor} />}
      {/* Banda nova começa só com o básico */}
      {banda && <Campo rotulo={t.perfil.contato} dica={t.perfil.dicaContato} name="contato" mascara={contato} defaultValue={banda.contato ?? ''} maxLength={255} required={false} />}
    </Formulario>
  )
}
