import { useState } from 'react'
import { api, type PerfilMusico } from '../api/cliente'
import { CidadeEstado, Formulario, Opcoes } from '../componentes/Formulario'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { instrumentos, niveis } from './listas'

type Props = { perfil?: PerfilMusico; botao: string; aoSalvar: () => Promise<void> | void }

export function FormularioMusico({ perfil, botao, aoSalvar }: Props) {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const [escolhidos, setEscolhidos] = useState(() => perfil?.instrumentosPrincipais?.split(', ').filter(Boolean) ?? [])
  // Instrumento salvo pelo site antigo que não está na lista continua aparecendo
  const lista = [...new Set([...Object.keys(instrumentos), ...escolhidos])]
  const nome = (texto: string, em: Record<string, string>) => (idioma === 'en' ? (em[texto] ?? texto) : texto)

  const alterna = (item: string) =>
    setEscolhidos((atuais) => (atuais.includes(item) ? atuais.filter((i) => i !== item) : [...atuais, item]))

  return (
    <Formulario
      botao={botao}
      enviar={async ({ cidade, estado, nivelHabilidade }) => {
        await api('POST', `/musicos/usuario/${usuario!.id}/completo`, {
          instrumentosPrincipais: escolhidos.join(', '),
          cidade,
          estado,
          nivelHabilidade,
        })
        await aoSalvar()
      }}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">{t.perfil.oQueToca}</legend>
        <div className="flex flex-wrap gap-2">
          {lista.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={escolhidos.includes(item)}
              className="min-h-11 rounded-full bg-aba px-4 font-semibold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta"
              onClick={() => alterna(item)}
            >
              {nome(item, instrumentos)}
            </button>
          ))}
        </div>
        {/* Deixa o formulário inválido enquanto nada foi escolhido */}
        <input className="sr-only" tabIndex={-1} aria-hidden="true" required readOnly value={escolhidos.join()} />
      </fieldset>
      <CidadeEstado cidade={perfil?.cidade} estado={perfil?.estado} />
      <Opcoes rotulo={t.perfil.nivel} name="nivelHabilidade" defaultValue={perfil?.nivelHabilidade ?? ''}>
        {Object.keys(niveis).map((nivel) => (
          <option key={nivel} value={nivel}>{nome(nivel, niveis)}</option>
        ))}
      </Opcoes>
    </Formulario>
  )
}
