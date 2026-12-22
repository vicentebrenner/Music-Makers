import { Camera, LoaderCircle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { api, ErroApi } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { BotaoIcone } from './BotaoIcone'
import { Excluir } from './Excluir'
import { estiloLeve } from './estilos'
import { Inicial } from './Inicial'

const LADO = 512

// Corta o meio e diminui aqui mesmo: o envio fica leve e a foto perde o local e a data em que foi tirada
async function corta(arquivo: File) {
  const imagem = await createImageBitmap(arquivo)
  const lado = Math.min(imagem.width, imagem.height)
  const tela = document.createElement('canvas')
  tela.width = tela.height = LADO
  const pincel = tela.getContext('2d')!
  pincel.fillStyle = '#fff'
  pincel.fillRect(0, 0, LADO, LADO)
  pincel.drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, LADO, LADO)
  return new Promise<Blob>((pronto, falhou) => tela.toBlob((foto) => (foto ? pronto(foto) : falhou(new Error('Sem imagem'))), 'image/jpeg', 0.85))
}

type Props = { nome: string; foto?: string | null; caminho: string; aoMudar: () => Promise<void> | void; className?: string }

export function TrocarFoto({ nome, foto, caminho, aoMudar, className = 'bg-fundo' }: Props) {
  const { t } = usePreferencias()
  const [enviando, setEnviando] = useState(false)
  const [tirando, setTirando] = useState(false)
  const [erro, setErro] = useState('')

  const envia = async (arquivo: File) => {
    setErro('')
    setEnviando(true)
    try {
      const cortada = await corta(arquivo).catch(() => {
        throw new ErroApi(0, t.foto.naoAbriu)
      })
      await api('PUT', caminho, cortada)
      await aoMudar()
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <Inicial nome={nome} foto={foto} className="size-20 text-4xl" />
        <div className="flex items-center gap-1">
          <label className={`${estiloLeve} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-[#3f8cff] ${className}`}>
            {enviando ? <LoaderCircle size={18} className="animate-spin" /> : <Camera size={18} />} {foto ? t.foto.trocar : t.foto.colocar}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={enviando}
              onChange={(e) => {
                const arquivo = e.target.files?.[0]
                e.target.value = ''
                if (arquivo) void envia(arquivo)
              }}
            />
          </label>
          {foto && <BotaoIcone nome={t.foto.tirar} Icone={Trash2} aoClicar={() => setTirando(true)} />}
        </div>
      </div>
      {erro && <div className="mt-3"><Erro texto={erro} /></div>}
      {tirando && <Excluir nome={t.foto.tirar} texto={t.foto.tirarTexto} botao={t.foto.tirar} caminho={caminho} aoFechar={() => setTirando(false)} depois={() => void aoMudar()} />}
    </div>
  )
}
