import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { api, tenta } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Confirma } from '../componentes/Confirma'
import { Escolha } from '../componentes/Escolha'
import { estiloPequeno } from '../componentes/Compartilhar'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

type Papel = 'GESTOR' | 'MUSICO'
type Estado = { papel: Papel | null; bandaId: number | null }

// Só para quem cuida do app: ver as telas como gestor e como músico, em uma banda fictícia
export function ModoTeste() {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const { escolhe } = useBanda()
  const { dados } = useBusca<Estado>('/teste')
  const [pergunta, setPergunta] = useState<'recomecar' | 'desligar'>()
  const [ocupado, setOcupado] = useState(false)
  if (!dados) return null

  const aplica = async (pedido: Promise<Estado | void>) => {
    const novo = await pedido
    await Promise.all([atualiza(), memoria.invalidateQueries()])
    if (novo?.bandaId) escolhe(novo.bandaId)
  }
  const troca = async (papel: Papel | 'DESLIGADO') => {
    if (ocupado || papel === (dados.papel ?? 'DESLIGADO')) return
    if (papel === 'DESLIGADO') return setPergunta('desligar')
    setOcupado(true)
    await tenta(aplica(api<Estado>('PUT', '/teste', { tipoUsuario: papel })))
    setOcupado(false)
  }

  return (
    <div className="rounded-[28px] bg-aba p-5 lg:col-span-2">
      <div className="max-w-xl"><Escolha className="bg-fundo" rotulo={t.teste.titulo} atual={dados.papel ?? 'DESLIGADO'} opcoes={[['DESLIGADO', t.teste.desligado], ['GESTOR', t.membros.gestor], ['MUSICO', t.conta.tipos.MUSICO]]} aoEscolher={(papel) => void troca(papel)} /></div>
      <p className="mt-3 text-[15px] text-wrap text-suave">{t.teste.texto}</p>
      {dados.papel && <button className={`${estiloPequeno} mt-3 bg-fundo`} onClick={() => setPergunta('recomecar')}><RotateCcw size={17} /> {t.teste.recomecar}</button>}
      {pergunta && (
        <Confirma
          perigo
          titulo={pergunta === 'desligar' ? t.teste.desligarTitulo : t.teste.recomecarTitulo}
          texto={pergunta === 'desligar' ? t.teste.desligarTexto : t.teste.recomecarTexto}
          botao={pergunta === 'desligar' ? t.config.desligar : t.teste.recomecar}
          enviar={() => aplica(pergunta === 'desligar' ? api('DELETE', '/teste') : api<Estado>('POST', '/teste/recomeco'))}
          aoFechar={() => setPergunta(undefined)}
        />
      )}
    </div>
  )
}
