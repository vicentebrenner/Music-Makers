import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode, type SubmitEvent } from 'react'
import { ErroApi } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { devolveRascunho, guardaRascunho, lembraRascunho } from './rascunho'
import { estiloBotao, estiloCaixinha, estiloCampo } from './estilos'

type FormularioProps = {
  botao: string
  perigo?: boolean
  enviar: (dados: Record<string, string>) => Promise<void>
  children?: ReactNode
  desligado?: boolean
  // Esvazia os campos depois de enviar
  limpa?: boolean
  // O botão fica preso embaixo da tela e só aparece quando algo muda
  fixo?: boolean
  // Em duas colunas no computador, para caber na Janela larga sem rolar
  duas?: boolean
  // Em três na tela grande
  tres?: boolean
}

const retrato = (form: HTMLFormElement) => new URLSearchParams([...new FormData(form)] as [string, string][]).toString()

export function Formulario({ botao, perigo, enviar, children, limpa, desligado, fixo, duas, tres }: FormularioProps) {
  const { t } = usePreferencias()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)
  const salvo = useRef('')
  const [mudou, setMudou] = useState(false)
  const [voltou, setVoltou] = useState(false)
  useEffect(() => {
    salvo.current = retrato(formulario.current!)
    setVoltou(devolveRascunho(formulario.current!))
  }, [])
  // Espera a tela se atualizar: nem todo campo daqui é um input comum
  const confere = () => fixo && setTimeout(() => formulario.current && setMudou(retrato(formulario.current) !== salvo.current))

  // A validação do navegador fala o idioma dele, não o escolhido no site
  const problema = (form: HTMLFormElement) => {
    // Em formulário por passos, o que ainda não apareceu fica para depois
    const invalidos = [...form.querySelectorAll<HTMLInputElement>('input:invalid')].filter((c) => !c.closest('[data-passo][hidden]'))
    const [campo] = invalidos
    if (!campo) return ''
    campo.focus()
    if (campo.validity.valueMissing) return new Set(invalidos.map((c) => c.name || c)).size > 1 ? t.formulario.vazios : t.formulario.vazio
    if (campo.validity.customError) return campo.validationMessage
    if (campo.type === 'email') return t.formulario.email
    if (campo.type === 'tel') return t.formulario.telefone
    return campo.type === 'password' ? t.formulario.senhaCurta : t.formulario.invalido
  }

  const aoEnviar = async (evento: SubmitEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const form = evento.currentTarget
    form.dataset.tentou = 'sim'
    const invalido = problema(form)
    setErro(invalido)
    if (invalido || enviando) return
    setEnviando(true)
    const rascunho = lembraRascunho(form)
    try {
      await enviar(Object.fromEntries(new FormData(form)) as Record<string, string>)
      delete form.dataset.tentou
      delete form.dataset.mexeu
      if (limpa) form.reset()
      salvo.current = retrato(form)
      setMudou(false)
    } catch (e) {
      // Em Entrar, 401 é senha errada: não pode tomar o lugar do texto que espera a pessoa voltar
      if (e instanceof ErroApi && e.status === 401 && !rascunho.onde.startsWith('/entrar ')) guardaRascunho(rascunho)
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    } finally {
      setEnviando(false)
    }
  }

  const mexeu = () => {
    setErro('')
    confere()
  }
  // A janela pergunta antes de jogar fora. Confirmação de exclusão não tem o que perder
  const escreveu = () => {
    if (!perigo) formulario.current!.dataset.mexeu = 'sim'
    mexeu()
  }
  const enviarBotao = (
    <button className={`${estiloBotao} ${duas ? 'md:col-span-full' : ''} justify-center disabled:opacity-60 ${perigo ? '!bg-perigo !text-white' : ''}`} disabled={enviando || desligado}>
      {enviando && <LoaderCircle size={20} className="animate-spin" />}
      {botao}
    </button>
  )

  return (
    <form ref={formulario} noValidate className={`group/form grid gap-4 ${duas ? 'md:grid-cols-2 md:items-start md:gap-x-6' : ''} ${tres ? 'lg:grid-cols-3' : ''}`} onSubmit={aoEnviar} onInput={escreveu} onClick={mexeu} onBlur={confere}>
      {voltou && <p role="status" className={`rounded-xl bg-(--t-selo) px-5 py-3 text-wrap text-(--t-selo-tinta) ${duas ? 'md:col-span-full' : ''}`}>{t.formulario.voltou}</p>}
      {children}
      {!fixo && <><div className={duas ? 'empty:hidden md:col-span-full' : 'contents'}><Erro texto={erro} /></div>{enviarBotao}</>}
      {fixo && mudou && <div className="surge sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 grid gap-2 rounded-xl bg-fundo/90 p-2 shadow-2xl backdrop-blur md:bottom-6"><Erro texto={erro} />{enviarBotao}</div>}
    </form>
  )
}

type CampoProps = ComponentProps<'input'> & { rotulo: string; dica?: string; mascara?: (texto: string) => string; aoLado?: ReactNode; porCima?: ReactNode }

export function Campo({ rotulo, dica, type = 'text', className = '', mascara, aoLado, porCima, onChange, ...props }: CampoProps) {
  const { t } = usePreferencias()
  const id = useId()
  const [visivel, setVisivel] = useState(false)
  const senha = type === 'password'
  // A regra da senha aparece enquanto ela está curta
  const [curta, setCurta] = useState(false)
  const ajuda = senha ? curta && dica : dica
  const rotuloOlho = visivel ? t.formulario.esconderSenha : t.formulario.mostrarSenha

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {rotulo}
      </label>
      <div className="relative">
        <input
          id={id}
          type={senha && visivel ? 'text' : type}
          required
          aria-describedby={ajuda ? `${id}-dica` : undefined}
          className={`${estiloCampo} ${senha ? 'pr-13' : ''} ${className}`}
          onChange={(e) => {
            const pronto = mascara?.(e.target.value) ?? e.target.value
            if (pronto !== e.target.value) e.target.value = pronto
            setCurta(pronto.length > 0 && pronto.length < (props.minLength ?? 0))
            onChange?.(e)
          }}
          {...props}
        />
        {porCima}
        {senha && (
          <button
            type="button"
            aria-label={rotuloOlho}
            title={rotuloOlho}
            className="absolute inset-y-0 right-0 grid w-13 place-items-center rounded-lg text-suave"
            onClick={() => setVisivel(!visivel)}
          >
            {visivel ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
      {aoLado && <div className="absolute top-0 right-0">{aoLado}</div>}
      {ajuda && (
        <p id={`${id}-dica`} className="mt-1.5 text-[15px] text-suave">
          {dica}
        </p>
      )}
    </div>
  )
}

// Cresce com o texto. Com "conta", mostra quantas letras já foram
export function Texto({ rotulo, conta, onChange, ...props }: ComponentProps<'textarea'> & { rotulo: string; conta?: boolean }) {
  const [letras, setLetras] = useState(String(props.defaultValue ?? '').length)
  return (
    <label className="block min-w-0 font-semibold">
      <span className="mb-1.5 flex justify-between gap-3">{rotulo} {conta && <span className="font-medium text-suave" aria-hidden="true">{letras}/{props.maxLength}</span>}</span>
      <textarea
        rows={3}
        className={`${estiloCampo} !h-auto min-h-28 resize-none py-3 font-medium [field-sizing:content]`}
        onChange={(e) => {
          setLetras(e.target.value.length)
          onChange?.(e)
        }}
        {...props}
      />
    </label>
  )
}

export function Marca({ rotulo, ...props }: ComponentProps<'input'> & { rotulo: string }) {
  return (
    <label className="flex min-h-11 items-center gap-3 font-semibold">
      <input type="checkbox" className={estiloCaixinha} {...props} />
      {rotulo}
    </label>
  )
}
