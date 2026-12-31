import { useState } from 'react'
import { api, type Calendario } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { Confirma } from '../componentes/Confirma'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'

export function JanelaCalendario({ aoFechar }: { aoFechar: () => void }) {
  const { t } = usePreferencias()
  return (
    <Janela titulo={t.config.calendario} aoFechar={aoFechar}>
      <p className="mb-5 text-wrap text-suave">{t.config.calendarioTexto}</p>
      <LinkCalendario />
    </Janela>
  )
}

function LinkCalendario() {
  const { t } = usePreferencias()
  const { dados, falhou, recarrega } = useBusca<Calendario>('/calendario')
  const [endereco, setEndereco] = useState('')
  const [copiado, setCopiado] = useState(false)
  const [pergunta, setPergunta] = useState<'trocar' | 'desligar'>()
  if (falhou && !dados) return <Erro texto={t.formulario.semConexao} />

  const cria = async () => {
    const novo = await api<Calendario>('POST', '/calendario')
    setEndereco(novo.endereco ?? '')
    setCopiado(false)
    await recarrega()
  }
  const desliga = async () => {
    await api('DELETE', '/calendario')
    setEndereco('')
    await recarrega()
  }
  const copia = () => navigator.clipboard.writeText(endereco).then(() => setCopiado(true), () => {})

  return (
    <>
      {endereco ? (
        <>
          <Campo rotulo={t.config.enderecoCalendario} dica={t.config.comoUsar} value={endereco} readOnly onFocus={(e) => e.target.select()} />
          <button className={`${estiloBotao} mt-4`} onClick={copia}>{copiado ? t.config.copiado : t.config.copiar}</button>
        </>
      ) : (
        <Formulario desligado={!dados} botao={dados?.ativo ? t.config.trocarEndereco : t.config.criarEndereco} enviar={async () => (dados?.ativo ? setPergunta('trocar') : cria())}>
          {dados?.ativo && <p className="text-wrap text-suave">{t.config.calendarioAtivo}</p>}
        </Formulario>
      )}
      {dados?.ativo && <button className={`${estiloLeve} mt-3 bg-aba`} onClick={() => setPergunta('desligar')}>{t.config.desligar}</button>}
      {pergunta && (
        <Confirma
          perigo={pergunta === 'desligar'}
          titulo={pergunta === 'desligar' ? t.config.desligarTitulo : t.config.trocarTitulo}
          texto={pergunta === 'desligar' ? t.config.desligarTexto : t.config.trocarTexto}
          botao={pergunta === 'desligar' ? t.config.desligar : t.config.trocarEndereco}
          enviar={pergunta === 'desligar' ? desliga : cria}
          aoFechar={() => setPergunta(undefined)}
        />
      )}
    </>
  )
}
