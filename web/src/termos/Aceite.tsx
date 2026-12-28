import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { api } from '../api/cliente'
import { estiloCaixinha } from '../componentes/estilos'
import { Formulario } from '../componentes/Formulario'
import { useSessao } from '../conta/contexto'
import { PaginaConta } from '../conta/PaginaConta'
import { usePreferencias } from '../preferencias/contexto'

const estiloLink = 'font-bold underline'

export function MarcaTermos() {
  const { t } = usePreferencias()
  return (
    <label className="flex min-h-11 items-center gap-2.5 text-[14.5px]">
      <input type="checkbox" required className={estiloCaixinha} />
      <span className="text-wrap">
        {t.termos.li} <Link className={estiloLink} to="/termos" target="_blank"><span className="sm:hidden">{t.termos.curto}</span><span className="max-sm:hidden">{t.termos.osTermos}</span></Link>{' '}
        {t.termos.eA} <Link className={estiloLink} to="/privacidade" target="_blank"><span className="sm:hidden">{t.termos.politicaCurta}</span><span className="max-sm:hidden">{t.termos.politica}</span></Link>
      </span>
    </label>
  )
}

// Quem entrou pelo Google ou já tinha conta aceita uma vez, antes de seguir. Os textos continuam abertos para ler
export function PedeAceite({ children }: { children: ReactNode }) {
  const { t } = usePreferencias()
  const { usuario, atualiza, sai } = useSessao()
  const { pathname } = useLocation()
  // Só o "não" vale: sem internet, a sessão guardada pode ser de antes dos termos
  if (usuario?.aceitouTermos !== false || ['/termos', '/privacidade'].includes(pathname)) return children
  return (
    <PaginaConta titulo={t.termos.antes} texto={t.termos.antesTexto}>
      <Formulario
        botao={t.termos.continuar}
        enviar={async () => {
          await api('PUT', '/conta/termos')
          await atualiza()
        }}
      >
        <MarcaTermos />
      </Formulario>
      <button className="justify-self-center py-2 font-semibold underline" onClick={() => void sai()}>{t.painel.sair}</button>
    </PaginaConta>
  )
}
