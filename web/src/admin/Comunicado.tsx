import { useState } from 'react'
import { useBusca } from '../api/useBusca'
import { Formulario, Texto } from '../componentes/Formulario'
import { Titulo } from '../componentes/Titulo'
import { Acao } from './Acao'
import { numero } from './numero'

const LIMITE = 250

export function Comunicado() {
  const { dados } = useBusca<{ pessoas: number }>('/avisos')
  const [texto, setTexto] = useState('')
  const [ingles, setIngles] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const pessoas = dados && `${numero(dados.pessoas)} ${dados.pessoas === 1 ? 'pessoa' : 'pessoas'}`
  return (
    <>
      <Titulo texto="Aviso para todos" descricao={`Um recado do Music Makers para todo mundo${pessoas ? `, hoje ${pessoas}` : ''}. Aparece no sininho e como notificação para quem ligou. Não sai e-mail. Use pouco: novidade grande ou parada do app.`} />
      <div className="max-w-xl rounded-[28px] bg-aba p-5 [&_textarea]:bg-fundo">
        <Formulario botao="Revisar e enviar" desligado={!texto.trim() || !ingles.trim()} enviar={async () => setConfirmando(true)}>
          <Texto rotulo="Em português" conta maxLength={LIMITE} rows={4} value={texto} onChange={(e) => {
            setTexto(e.target.value)
            setEnviado(false)
          }} />
          <Texto rotulo="Em inglês" conta lang="en" maxLength={LIMITE} rows={4} value={ingles} onChange={(e) => {
            setIngles(e.target.value)
            setEnviado(false)
          }} />
          <p role="status" className="font-semibold empty:hidden">{enviado && 'Aviso enviado.'}</p>
          <p className="text-[15px] text-suave">Cada pessoa recebe só o texto no idioma da conta dela. Escreva os dois: o app não traduz.</p>
        </Formulario>
      </div>
      {confirmando && (
        <Acao
          titulo={pessoas ? `Avisar ${pessoas}?` : 'Avisar todos?'}
          texto={`Em português: “${texto.trim()}” Em inglês: “${ingles.trim()}” Depois de enviado, não dá para apagar.`}
          botao="Enviar"
          metodo="POST"
          caminho="/avisos"
          corpo={{ texto, textoIngles: ingles }}
          depois={() => {
            setTexto('')
            setIngles('')
            setEnviado(true)
          }}
          aoFechar={() => setConfirmando(false)}
        />
      )}
    </>
  )
}
