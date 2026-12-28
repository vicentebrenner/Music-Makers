import { Flag } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { api } from '../api/cliente'
import { Formulario, Texto } from '../componentes/Formulario'
import { Opcoes } from '../componentes/Opcoes'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'

export const estiloDiscreto = 'inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold text-suave hover:underline'

export function Denunciar({ tipo, alvo, className = 'mt-3 text-center', children }: { tipo: 'MUSICO' | 'BANDA' | 'VAGA' | 'CANDIDATURA'; alvo: string; className?: string; children?: ReactNode }) {
  const { t } = usePreferencias()
  const [aberto, setAberto] = useState(false)
  const [enviada, setEnviada] = useState(false)
  return (
    <div className={className}>
      <button className={estiloDiscreto} onClick={() => setAberto(true)}>
        <Flag size={16} aria-hidden="true" /> {t.denuncia.botao}
      </button>
      {children}
      {aberto && (
        <Janela titulo={t.denuncia.titulo} aoFechar={() => setAberto(false)}>
          <div className="text-left">
            {enviada ? (
              <p role="status" className="text-wrap">{t.denuncia.enviada}</p>
            ) : (
              <Formulario
                botao={t.denuncia.enviar}
                enviar={async ({ motivo, detalhe }) => {
                  await api('POST', '/denuncias', { tipo, alvo, motivo, detalhe })
                  setEnviada(true)
                }}
              >
                <p className="text-wrap text-suave">{tipo === 'CANDIDATURA' ? t.denuncia.textoCandidatura : t.denuncia.texto}</p>
                <Opcoes rotulo={t.denuncia.motivo} name="motivo" itens={Object.entries(t.denuncia.motivos).map(([valor, nome]) => ({ valor, nome }))} />
                <Texto rotulo={t.denuncia.detalhe} name="detalhe" maxLength={500} />
              </Formulario>
            )}
          </div>
        </Janela>
      )}
    </div>
  )
}
