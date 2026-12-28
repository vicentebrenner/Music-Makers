import { ChevronDown } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { api, type PerfilMusico } from '../api/cliente'
import { CampoVideos } from '../componentes/CampoVideos'
import { estiloEscolha, estiloLeve } from '../componentes/estilos'
import { telefone, TELEFONE } from '../componentes/mascaras'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { Campo, Formulario, Marca, Texto } from '../componentes/Formulario'
import { Opcoes } from '../componentes/Opcoes'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { Estilos } from './Estilos'
import { emItens, instrumentos, niveis, noIdioma } from './listas'

const COMUNS = 8
// Dentro do cartão cinza, os campos ficam com a cor do fundo da página
const estiloCartao =
  'grid min-w-0 content-start gap-4 rounded-[28px] bg-aba p-5 [&_[aria-pressed=false]]:bg-fundo [&_input]:bg-fundo [&_[aria-haspopup]]:bg-fundo [&_textarea]:bg-fundo'

type Props = { perfil?: PerfilMusico; completo?: boolean; botao: string; aoSalvar: () => Promise<void> | void }

export function FormularioMusico({ perfil, completo, botao, aoSalvar }: Props) {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const [escolhidos, setEscolhidos] = useState(() => perfil?.instrumentosPrincipais?.split(', ').filter(Boolean) ?? [])
  const [publica, setPublica] = useState(perfil?.publico ?? false)
  // Instrumento salvo pelo site antigo que não está na lista continua aparecendo
  const conhecidos = Object.keys(instrumentos)
  const [todos, setTodos] = useState(false)
  const lista = [...new Set([...(todos ? conhecidos : conhecidos.slice(0, COMUNS)), ...escolhidos])]

  const alterna = (item: string) =>
    setEscolhidos((atuais) => (atuais.includes(item) ? atuais.filter((i) => i !== item) : [...atuais, item]))

  const toca = (
    <>
      <fieldset>
        <legend className="mb-2 font-semibold">{t.perfil.oQueToca}</legend>
        <div className="flex flex-wrap gap-2">
          {lista.map((item, i) => (
            <button
              key={item}
              type="button"
              aria-pressed={escolhidos.includes(item)}
              className={`${estiloEscolha} ${todos ? 'surge' : ''}`}
              style={{ '--n': Math.max(0, i - COMUNS) / 2 } as CSSProperties}
              onClick={() => alterna(item)}
            >
              {noIdioma(item, instrumentos, idioma)}
            </button>
          ))}
          <button type="button" aria-expanded={todos} className={`${estiloLeve} !px-3`} onClick={() => setTodos(!todos)}>
            {todos ? t.perfil.verMenos : t.perfil.verTodos} <ChevronDown size={18} className={`transition-transform ${todos ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {/* Deixa o formulário inválido enquanto nada foi escolhido */}
        <input className="sr-only" tabIndex={-1} aria-hidden="true" required value={escolhidos.join()} onChange={() => {}} />
      </fieldset>
      <CidadeEstado cidade={perfil?.cidade} estado={perfil?.estado} />
      <Opcoes rotulo={t.perfil.nivel} name="nivelHabilidade" inicial={perfil?.nivelHabilidade ?? ''} itens={emItens(niveis, idioma)} />
    </>
  )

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
      {!completo && toca}
      {completo && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <section className={estiloCartao}>
            <h2 className="text-2xl">{t.perfil.comecoMusico.titulo}</h2>
            {toca}
            <Estilos name="generosMusicais" inicial={perfil?.generosMusicais} maximo={255} />
          </section>
          <section className={estiloCartao}>
            <div>
              <h2 className="text-2xl">{t.perfil.pagina}</h2>
              <p className="mt-2 text-[15px] text-wrap text-suave">{t.perfil.paginaTexto}</p>
            </div>
            <Marca rotulo={t.perfil.ligada} name="publico" checked={publica} onChange={(e) => setPublica(e.target.checked)} />
            <Campo rotulo={t.perfil.usuario} dica={`${location.host}/m/...`} name="username" autoCapitalize="none" minLength={3} maxLength={30} required={publica} defaultValue={perfil?.username ?? ''} />
            <Texto rotulo={t.perfil.sobre} placeholder={t.perfil.dicaSobre} name="biografia" rows={4} maxLength={3000} defaultValue={perfil?.biografia ?? ''} />
            <CampoVideos name="linkVideos" inicial={perfil?.linkVideos} />
            <Campo rotulo={t.perfil.whatsapp} name="whatsapp" type="tel" autoComplete="tel-national" placeholder="(51) 99999-0000" mascara={telefone} pattern={TELEFONE} required={false} defaultValue={telefone(perfil?.whatsapp ?? '')} />
            <div>
              <Marca rotulo={t.perfil.mostraWhatsapp} name="mostraWhatsapp" defaultChecked={perfil?.mostraWhatsapp} />
              <Marca rotulo={t.perfil.mostraEmail} name="mostraEmail" defaultChecked={perfil?.mostraEmail} />
              <p className="mt-1 text-[15px] text-wrap text-suave">{t.perfil.contatoTexto}</p>
            </div>
          </section>
        </div>
      )}
    </Formulario>
  )
}
