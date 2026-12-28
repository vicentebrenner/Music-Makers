import { Camera, Image, LoaderCircle, Pencil, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { api, ErroApi } from '../api/cliente'
import { usePreferencias } from '../preferencias/contexto'
import { Erro } from './Aviso'
import { Excluir } from './Excluir'
import { Foto } from './Foto'
import { Lista } from './Lista'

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

type Props = { banda?: boolean; foto?: string | null; caminho: string; aoMudar: () => Promise<void> | void; className?: string }

// Tocar na foto abre as opções. A câmera só aparece onde ela costuma existir
export function TrocarFoto({ banda, foto, caminho, aoMudar, className = 'size-24' }: Props) {
  const { t } = usePreferencias()
  const botao = useRef<HTMLButtonElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const [aberta, setAberta] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [tirando, setTirando] = useState(false)
  const [erro, setErro] = useState('')
  const celular = matchMedia('(pointer: coarse)').matches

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
  const escolhe = (acao: string) => {
    if (acao === 'tirar') return setTirando(true)
    const lado = banda ? 'environment' : 'user'
    if (acao === 'camera') campo.current!.setAttribute('capture', lado)
    else campo.current!.removeAttribute('capture')
    campo.current!.click()
  }
  const nome = foto ? t.foto.trocar : t.foto.colocar

  return (
    <div className="shrink-0">
      <button ref={botao} type="button" className="group relative block rounded-full" aria-label={nome} title={nome} aria-haspopup="listbox" aria-expanded={aberta} disabled={enviando} onClick={() => setAberta(true)}>
        <Foto banda={banda} foto={foto} className={className} />
        <span className={`absolute inset-0 grid place-items-center rounded-full bg-black/50 text-white transition-opacity ${enviando ? '' : 'opacity-0 pointer-fine:group-hover:opacity-100'}`}>{enviando ? <LoaderCircle size={26} className="animate-spin" /> : <Camera size={26} />}</span>
        <span className="absolute -right-0.5 -bottom-0.5 grid size-9 place-items-center rounded-full bg-botao text-botao-tinta ring-4 ring-aba pointer-fine:hidden"><Pencil size={15} /></span>
      </button>
      <input
        ref={campo}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const arquivo = e.target.files?.[0]
          e.target.value = ''
          if (arquivo) void envia(arquivo)
        }}
      />
      {aberta && (
        <Lista
          ancora={botao}
          rotulo={nome}
          itens={[
            ...(celular ? [{ valor: 'camera', nome: t.foto.camera, icone: <Camera size={20} /> }] : []),
            { valor: 'galeria', nome: celular ? t.foto.galeria : t.foto.enviar, icone: <Image size={20} /> },
            ...(foto ? [{ valor: 'tirar', nome: t.foto.tirar, icone: <Trash2 size={20} /> }] : []),
          ]}
          aoEscolher={escolhe}
          aoFechar={() => setAberta(false)}
        />
      )}
      {erro && <div className="mt-3"><Erro texto={erro} /></div>}
      {tirando && <Excluir nome={t.foto.tirar} texto={t.foto.tirarTexto} botao={t.foto.tirar} caminho={caminho} aoFechar={() => setTirando(false)} depois={() => void aoMudar()} />}
    </div>
  )
}
