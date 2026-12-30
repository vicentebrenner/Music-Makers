import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, ErroApi, type Usuario } from '../api/cliente'
import { estiloLeve } from '../componentes/estilos'
import { usePreferencias } from '../preferencias/contexto'
import { useSessao } from './contexto'

export function BotaoDemo({ className = '' }: { className?: string }) {
  const { t } = usePreferencias()
  const { entra } = useSessao()
  const vai = useNavigate()
  const [erro, setErro] = useState('')
  const abre = async () => {
    setErro('')
    try {
      entra(await api<Usuario>('POST', '/sessao/demonstracao'))
      void vai('/painel')
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    }
  }
  return (
    <>
      <button className={`${estiloLeve} min-h-12 bg-aba ${className}`} onClick={abre}>{t.demo.ver}</button>
      {erro && <p role="alert" className="text-[15px] text-suave">{erro}</p>}
    </>
  )
}

export function AvisoDemo() {
  const { t } = usePreferencias()
  const { usuario, sai } = useSessao()
  const vai = useNavigate()
  if (!usuario?.demonstracao) return null
  return (
    <div role="status" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-(--t-selo) p-4 text-[15px] font-semibold text-(--t-selo-tinta)">
      <span className="min-w-0 flex-1">{t.demo.aviso}</span>
      <button className="min-h-11 rounded-lg bg-fundo px-5 font-bold text-tinta" onClick={() => void sai().then(() => vai('/cadastro'))}>{t.criarConta}</button>
    </div>
  )
}
