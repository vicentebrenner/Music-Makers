import { ChevronDown, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode, type SubmitEvent } from 'react'
import { ErroApi } from '../api/cliente'
import { estados } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { estiloBotao, estiloCampo } from './estilos'

type FormularioProps = {
  botao: string
  perigo?: boolean
  enviar: (dados: Record<string, string>) => Promise<void>
  children?: ReactNode
  // Esvazia os campos depois de enviar
  limpa?: boolean
}

export function Formulario({ botao, perigo, enviar, children, limpa }: FormularioProps) {
  const { t } = usePreferencias()
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // A validação do navegador fala o idioma dele, não o escolhido no site
  const problema = (form: HTMLFormElement) => {
    const campo = form.querySelector<HTMLInputElement | HTMLSelectElement>('input:invalid, select:invalid')
    if (!campo) return ''
    campo.focus()
    if (campo.validity.valueMissing) return t.formulario.vazio
    if (campo.type === 'email') return t.formulario.email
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
      <button className={`${estiloBotao} justify-center disabled:opacity-60 ${perigo ? '!bg-perigo !text-white' : ''}`} disabled={enviando}>
        {enviando && <LoaderCircle size={20} className="animate-spin" />}
        {botao}
      </button>
    </form>
  )
}

type OpcoesProps = ComponentProps<'select'> & { rotulo: string }

export function Opcoes({ rotulo, children, ...props }: OpcoesProps) {
  return (
    <label className="block font-semibold">
      <span className="mb-1.5 block">{rotulo}</span>
      <span className="relative block">
        <select required className={`${estiloCampo} appearance-none pr-10 font-medium`} {...props}>
          <option value="" disabled />
          {children}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute inset-y-0 right-4 my-auto text-suave" />
      </span>
    </label>
  )
}

export function CidadeEstado({ cidade, estado }: { cidade?: string | null; estado?: string | null }) {
  const { t } = usePreferencias()
  return (
    <div className="grid grid-cols-[1fr_110px] gap-3">
      <Campo rotulo={t.perfil.cidade} name="cidade" autoComplete="address-level2" defaultValue={cidade ?? ''} maxLength={150} />
      <Opcoes rotulo={t.perfil.estado} name="estado" autoComplete="address-level1" defaultValue={estado ?? ''}>
        {estados.map((uf) => (
          <option key={uf}>{uf}</option>
        ))}
      </Opcoes>
    </div>
  )
}

type CampoProps = ComponentProps<'input'> & { rotulo: string; dica?: string }

export function Campo({ rotulo, dica, type = 'text', className = '', ...props }: CampoProps) {
  const { t } = usePreferencias()
  const id = useId()
  const [visivel, setVisivel] = useState(false)
  const senha = type === 'password'
  const rotuloOlho = visivel ? t.formulario.esconderSenha : t.formulario.mostrarSenha

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {rotulo}
      </label>
      <div className="relative">
        <input
          id={id}
          type={senha && visivel ? 'text' : type}
          required
          aria-describedby={dica && `${id}-dica`}
          className={`${estiloCampo} ${senha ? 'pr-13' : ''} ${className}`}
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
      {dica && (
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
      <input type="checkbox" className="size-5 accent-destaque" {...props} />
      {rotulo}
    </label>
  )
}
