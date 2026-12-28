import { useState } from 'react'
import { api, tenta } from '../api/cliente'
import { Liga } from '../componentes/Liga'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

export function EscolheEmails() {
  const { t } = usePreferencias()
  const { usuario, atualiza } = useSessao()
  const [desligados, setDesligados] = useState(() => (usuario!.emailsDesligados || '').split(',').filter(Boolean))
  const troca = (tipo: string, ligado: boolean) => {
    const novos = ligado ? desligados.filter((d) => d !== tipo) : [...desligados, tipo]
    setDesligados(novos)
    void tenta(api('PUT', '/conta/preferencias', { emailsDesligados: novos.join() }).then(atualiza))
  }
  return (
    <>
      <p className="mb-4 text-wrap text-suave">{t.config.emailsTexto}</p>
      {Object.entries(t.config.emailsNomes).map(([tipo, nome]) => <Liga key={tipo} rotulo={nome} ligado={!desligados.includes(tipo)} aoMudar={(ligado) => troca(tipo, ligado)} />)}
    </>
  )
}
