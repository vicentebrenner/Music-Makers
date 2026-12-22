import { useState } from 'react'
import { api, type PerfilMusico } from '../api/cliente'
import { Campo, CidadeEstado, Formulario, Marca, Opcoes, Texto } from '../componentes/Formulario'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { instrumentos, niveis, noIdioma } from './listas'

type Props = { perfil?: PerfilMusico; completo?: boolean; botao: string; aoSalvar: () => Promise<void> | void }

export function FormularioMusico({ perfil, completo, botao, aoSalvar }: Props) {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const [escolhidos, setEscolhidos] = useState(() => perfil?.instrumentosPrincipais?.split(', ').filter(Boolean) ?? [])
  const [publica, setPublica] = useState(perfil?.publico ?? false)
  // Instrumento salvo pelo site antigo que não está na lista continua aparecendo
  const lista = [...new Set([...Object.keys(instrumentos), ...escolhidos])]

  const alterna = (item: string) =>
    setEscolhidos((atuais) => (atuais.includes(item) ? atuais.filter((i) => i !== item) : [...atuais, item]))

  return (
    <Formulario
      botao={botao}
      enviar={async ({ publico, mostraWhatsapp, mostraEmail, ...campos }) => {
        await api('POST', `/musicos/usuario/${usuario!.id}/completo`, {
          instrumentosPrincipais: escolhidos.join(', '),
          ...campos,
          ...(completo && { publico: Boolean(publico), mostraWhatsapp: Boolean(mostraWhatsapp), mostraEmail: Boolean(mostraEmail) }),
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
              {noIdioma(item, instrumentos, idioma)}
            </button>
          ))}
        </div>
        {/* Deixa o formulário inválido enquanto nada foi escolhido */}
        <input className="sr-only" tabIndex={-1} aria-hidden="true" required value={escolhidos.join()} onChange={() => {}} />
      </fieldset>
      <CidadeEstado cidade={perfil?.cidade} estado={perfil?.estado} />
      <Opcoes rotulo={t.perfil.nivel} name="nivelHabilidade" defaultValue={perfil?.nivelHabilidade ?? ''}>
        {Object.keys(niveis).map((nivel) => (
          <option key={nivel} value={nivel}>{noIdioma(nivel, niveis, idioma)}</option>
        ))}
      </Opcoes>
      {completo && (
        <>
          <Campo rotulo={t.perfil.estilo} dica={t.perfil.dicaEstilo} name="generosMusicais" required={false} maxLength={255} defaultValue={perfil?.generosMusicais ?? ''} />
          <Texto rotulo={t.perfil.sobre} placeholder={t.perfil.dicaSobre} name="biografia" rows={4} maxLength={3000} defaultValue={perfil?.biografia ?? ''} />
          <Texto rotulo={t.perfil.videos} placeholder={t.perfil.dicaVideos} name="linkVideos" defaultValue={perfil?.linkVideos ?? ''} />
          <fieldset className="mt-4 grid gap-4 rounded-[28px] bg-aba p-5">
            <legend className="float-left text-2xl font-[850] tracking-tight">{t.perfil.pagina}</legend>
            <p className="clear-both text-[15px] text-wrap text-suave">{t.perfil.paginaTexto}</p>
            <Marca rotulo={t.perfil.ligada} name="publico" checked={publica} onChange={(e) => setPublica(e.target.checked)} />
            <Campo rotulo={t.perfil.usuario} dica={`${location.host}/m/...`} name="username" className="bg-fundo" autoCapitalize="none" minLength={3} maxLength={30} required={publica} defaultValue={perfil?.username ?? ''} />
            <Campo rotulo={t.perfil.whatsapp} name="whatsapp" type="tel" className="bg-fundo" required={false} maxLength={30} defaultValue={perfil?.whatsapp ?? ''} />
            <div>
              <Marca rotulo={t.perfil.mostraWhatsapp} name="mostraWhatsapp" defaultChecked={perfil?.mostraWhatsapp} />
              <Marca rotulo={t.perfil.mostraEmail} name="mostraEmail" defaultChecked={perfil?.mostraEmail} />
              <p className="mt-1 text-[15px] text-wrap text-suave">{t.perfil.contatoTexto}</p>
            </div>
          </fieldset>
        </>
      )}
    </Formulario>
  )
}
