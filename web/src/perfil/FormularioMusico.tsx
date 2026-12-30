import { ChevronDown } from 'lucide-react'
import { createElement, useState, type CSSProperties, type ReactNode } from 'react'
import { api, type PerfilMusico } from '../api/cliente'
import { Ajuda } from '../componentes/Ajuda'
import { CampoEndereco } from '../componentes/CampoEndereco'
import { CampoVideos } from '../componentes/CampoVideos'
import { estiloLeve } from '../componentes/estilos'
import { telefone, TELEFONE } from '../componentes/mascaras'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { Liga } from '../componentes/Liga'
import { Opcoes } from '../componentes/Opcoes'
import { useSessao } from '../conta/contexto'
import type { Passos } from '../conta/usePassos'
import { usePreferencias } from '../preferencias/contexto'
import { Cores } from './Cores'
import { Estilos } from './Estilos'
import { iconeDo } from './icones'
import { emItens, instrumentos, niveis, noIdioma } from './listas'

const COMUNS = 8
// Dentro do cartão cinza, os campos ficam com a cor do fundo da página
const estiloCartao =
  'grid min-w-0 gap-5 rounded-xl bg-aba p-5 sm:p-6 [&_[aria-pressed=false]]:bg-fundo [&_input]:bg-fundo [&_[aria-haspopup]]:bg-fundo [&_textarea]:bg-fundo'

// No primeiro acesso, uma pergunta por vez: instrumentos, estilos, cidade com nível e o que vier em children
type Props = { perfil?: PerfilMusico; completo?: boolean; passos?: Passos; children?: ReactNode; botao: string; aoSalvar: () => Promise<void> | void }

export function FormularioMusico({ perfil, completo, passos, children, botao, aoSalvar }: Props) {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const [escolhidos, setEscolhidos] = useState(() => perfil?.instrumentosPrincipais?.split(', ').filter(Boolean) ?? [])
  const [whatsapp, setWhatsapp] = useState(perfil?.mostraWhatsapp ?? false)
  const [email, setEmail] = useState(perfil?.mostraEmail ?? false)
  // Instrumento salvo pelo site antigo que não está na lista continua aparecendo
  const conhecidos = Object.keys(instrumentos)
  const [todos, setTodos] = useState(false)
  const lista = [...new Set([...(todos ? conhecidos : conhecidos.slice(0, COMUNS)), ...escolhidos])]

  const alterna = (item: string) =>
    setEscolhidos((atuais) => (atuais.includes(item) ? atuais.filter((i) => i !== item) : [...atuais, item]))

  const instrumentosQueToca = (
    <fieldset className="min-w-0">
      <legend className={completo ? 'mb-4 text-2xl font-extrabold tracking-tight' : 'mb-2 font-semibold'}>{completo ? t.perfil.oQueTocaVoce : t.perfil.oQueToca}</legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
        {lista.map((item, i) => (
          <button
            key={item}
            type="button"
            aria-pressed={escolhidos.includes(item)}
            className={`grid min-h-20 content-center justify-items-center gap-1.5 rounded-lg border border-linha bg-aba px-1.5 py-2 text-center text-[15px] leading-tight font-semibold transition-colors aria-pressed:border-transparent aria-pressed:bg-botao aria-pressed:text-botao-tinta ${todos ? 'surge' : ''}`}
            style={{ '--n': Math.max(0, i - COMUNS) / 2 } as CSSProperties}
            onClick={() => alterna(item)}
          >
            {createElement(iconeDo(item), { size: 24, 'aria-hidden': true })} {noIdioma(item, instrumentos, idioma)}
          </button>
        ))}
        <button type="button" aria-expanded={todos} className={`${estiloLeve} col-span-full justify-self-start !px-3`} onClick={() => setTodos(!todos)}>
          {todos ? t.perfil.verMenos : t.perfil.verTodos} <ChevronDown size={18} className={`transition-transform ${todos ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {/* Deixa o formulário inválido enquanto nada foi escolhido */}
      <input className="sr-only" inputMode="none" tabIndex={-1} aria-hidden="true" required name="instrumentosPrincipais" value={escolhidos.join(', ')} onChange={() => {}} />
    </fieldset>
  )
  const falta = passos && passos.atual < passos.total - 1
  const cidade = <CidadeEstado cidade={perfil?.cidade} estado={perfil?.estado} />
  const nivel = <Opcoes rotulo={t.perfil.nivel} name="nivelHabilidade" inicial={perfil?.nivelHabilidade ?? ''} itens={emItens(niveis, idioma)} />

  return (
    <Formulario
      fixo={completo}
      botao={falta ? t.termos.continuar : botao}
      enviar={async ({ mostraWhatsapp, mostraEmail, ...campos }) => {
        if (falta) return passos.segue()
        await api('POST', `/musicos/usuario/${usuario!.id}/completo`, {
          ...campos,
          ...(completo && { mostraWhatsapp: Boolean(mostraWhatsapp), mostraEmail: Boolean(mostraEmail) }),
        })
        await aoSalvar()
      }}
    >
      {passos && (
        <>
          {/* O título da página já faz a pergunta */}
          <div {...passos.parte(0)} className="[&_legend]:sr-only">{instrumentosQueToca}</div>
          <div {...passos.parte(1)} className="[&_legend]:sr-only"><Estilos name="generosMusicais" maximo={255} /></div>
          <div {...passos.parte(2)} className="grid gap-4">{cidade}{nivel}</div>
          <div {...passos.parte(3)}>{children}</div>
        </>
      )}
      {completo && (
        <>
          <section className={estiloCartao}>
            {instrumentosQueToca}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{nivel}{cidade}</div>
            <Estilos name="generosMusicais" inicial={perfil?.generosMusicais} maximo={255} />
          </section>
          <section className={estiloCartao}>
            <Texto rotulo={t.perfil.sobre} placeholder={t.perfil.dicaSobre} name="biografia" maxLength={3000} conta defaultValue={perfil?.biografia ?? ''} />
          </section>
          <section className={estiloCartao}><CampoVideos name="linkVideos" inicial={perfil?.linkVideos} /></section>
          <section className={estiloCartao}>
            <div className="-my-2 flex items-center gap-1"><h2 className="text-2xl">{t.contato}</h2><Ajuda texto={t.perfil.contatoTexto} /></div>
            <div className="grid grid-cols-1 items-start gap-x-8 gap-y-3 md:grid-cols-2">
              <Campo rotulo={t.perfil.whatsapp} name="whatsapp" type="tel" autoComplete="tel-national" placeholder="(51) 99999-0000" mascara={telefone} pattern={TELEFONE} required={false} defaultValue={telefone(perfil?.whatsapp ?? '')} />
              <div>
                <Liga rotulo={t.perfil.mostraWhatsapp} name="mostraWhatsapp" ligado={whatsapp} aoMudar={setWhatsapp} />
                <Liga rotulo={t.perfil.mostraEmail} name="mostraEmail" ligado={email} aoMudar={setEmail} />
              </div>
            </div>
          </section>
          <section className={estiloCartao}>
            <CampoEndereco rotulo={t.perfil.usuario} name="username" raiz="/m/" required={perfil?.publico} inicial={perfil?.username} />
            <Cores padrao="GRAFITE" rotulo={t.perfil.corDaPagina} inicial={perfil?.cor} nome={usuario!.nome} foto={usuario!.foto} estilo={perfil?.generosMusicais} />
          </section>
        </>
      )}
    </Formulario>
  )
}
