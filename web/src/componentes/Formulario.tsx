import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode, type SubmitEvent } from 'react'
import { ErroApi } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { estiloBotao, estiloCaixinha, estiloCampo } from './estilos'

type FormularioProps = {
  botao: string
  perigo?: boolean
  enviar: (dados: Record<string, string>) => Promise<void>
  children?: ReactNode
  desligado?: boolean
  // Esvazia os campos depois de enviar
  limpa?: boolean
}

export function Formulario({ botao, perigo, enviar, children, limpa, desligado }: FormularioProps) {
  const { t } = usePreferencias()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // A validação do navegador fala o idioma dele, não o escolhido no site
  const problema = (form: HTMLFormElement) => {
    const campo = form.querySelector<HTMLInputElement>('input:invalid')
    if (!campo) return ''
    campo.focus()
    if (campo.validity.valueMissing) return t.formulario.vazio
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
    try {
      await enviar(Object.fromEntries(new FormData(form)) as Record<string, string>)
      delete form.dataset.tentou
      if (limpa) form.reset()
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form noValidate className="group/form grid gap-4" onSubmit={aoEnviar} onInput={() => setErro('')} onClick={() => setErro('')}>
      {children}
      <Erro texto={erro} />
      <button className={`${estiloBotao} justify-center disabled:opacity-60 ${perigo ? '!bg-perigo !text-white' : ''}`} disabled={enviando || desligado}>
        {enviando && <LoaderCircle size={20} className="animate-spin" />}
        {botao}
      </button>
    </form>
  )
}

type CampoProps = ComponentProps<'input'> & { rotulo: string; dica?: string; mascara?: (texto: string) => string; aoLado?: ReactNode }

export function Campo({ rotulo, dica, type = 'text', className = '', mascara, aoLado, onChange, ...props }: CampoProps) {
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
        {senha && (
          <button
            type="button"
            aria-label={rotuloOlho}
            title={rotuloOlho}
            className="absolute inset-y-0 right-0 grid w-13 place-items-center rounded-2xl text-suave"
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

export function Texto({ rotulo, ...props }: ComponentProps<'textarea'> & { rotulo: string }) {
  return (
    <label className="block font-semibold">
      <span className="mb-1.5 block">{rotulo}</span>
      <textarea rows={3} className={`${estiloCampo} min-h-24 py-3 font-medium`} {...props} />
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
