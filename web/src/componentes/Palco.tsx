import type { ReactNode } from 'react'

const porEstilo: [RegExp, string][] = [[/ga[uú]ch|bandinha|forr/i, 'gaita'], [/sertanej|gospel|mpb|samba|pagode/i, 'violao'], [/pop|funk/i, 'bateria']]

// Faixa baixa, com o texto no pé. No celular, só o texto: a lista importa mais
export const palcoBaixo = 'flex flex-col justify-end p-4 max-md:[&>img]:hidden sm:p-7 md:min-h-48'

type Props = {
  foto?: string | null
  // Sem foto, o instrumento que combina com o estilo da banda
  estilo?: string | null
  className?: string
  children: ReactNode
}

// A faixa de destaque, escura nos dois temas: luz de show na cor da banda, com a foto dela ou um instrumento
export function Palco({ foto, estilo, className, children }: Props) {
  const instrumento = porEstilo.find(([combina]) => combina.test(estilo ?? ''))?.[1] ?? 'guitarra'
  return (
    <section className={`cena rounded-xl ${className}`}>
      <div className="luz" />
      {foto
        ? <img className="retrato" src={`/api/publico/fotos/${foto}.jpg`} alt="" />
        : <img className="instrumento" src={`/instrumentos/${instrumento}-claro.webp`} alt="" width={852} height={571} />}
      <div className="chao" />
      {children}
    </section>
  )
}
