import { Mail } from 'lucide-react'
import { useState } from 'react'
import { api, tenta } from '../api/cliente'
import { Liga } from '../componentes/Liga'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

// Uma chave para todos. Ligada, mostra um por um
export function EscolheEmails() {
  const { t } = usePreferencias()
  const { usuario, atualiza } = useSessao()
  const nomes = Object.entries(t.config.emailsNomes)
  const [desligados, setDesligados] = useState(() => (usuario!.emailsDesligados || '').split(',').filter(Boolean))
  const salva = (novos: string[]) => {
    setDesligados(novos)
    void tenta(api('PUT', '/conta/preferencias', { emailsDesligados: novos.join() }).then(atualiza))
  }
  const algum = desligados.length < nomes.length
  return (
    <div id="emails" className="px-5 py-2">
      <Liga Icone={Mail} rotulo={t.config.porEmail} ligado={algum} aoMudar={(ligado) => salva(ligado ? [] : nomes.map(([tipo]) => tipo))} />
      <p className="pb-1 pl-9 text-[15px] text-wrap text-suave">{t.config.emailsTexto}</p>
      {algum && (
        <div className="ml-9 border-l border-linha pl-4">
          {nomes.map(([tipo, nome]) => <Liga key={tipo} rotulo={nome} ligado={!desligados.includes(tipo)} aoMudar={(ligado) => salva(ligado ? desligados.filter((d) => d !== tipo) : [...desligados, tipo])} />)}
        </div>
      )}
    </div>
  )
}
