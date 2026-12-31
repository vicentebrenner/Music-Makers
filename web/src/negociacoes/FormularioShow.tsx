import { useState } from 'react'
import { chave, somaDias } from '../agenda/datas'
import { api, ErroApi, type Negociacao } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { leValor, mascara, reais } from '../caixa/dinheiro'
import { CampoData, CampoHora } from '../componentes/DataHora'
import { Campo, Formulario, Marca } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'

// Fechou: o cartão vira show na agenda e dinheiro a receber
export function FormularioShow({ negociacao: n, aoFechar }: { negociacao: Negociacao; aoFechar: () => void }) {
  const { t, idioma } = usePreferencias()
  const { pode } = useBanda()
  const [comeca, setComeca] = useState('21:00')
  const [termina, setTermina] = useState('23:00')
  const [lancar, setLancar] = useState(true)
  const lanca = pode('financeiro') && n.valor !== null

  const enviar = async (dados: Record<string, string>) => {
    if (!dados.dia) throw new ErroApi(0, t.negociacoes.semDia)
    const sinal = lanca && lancar && dados.sinal ? leValor(dados.sinal) : null
    if (sinal !== null && !(sinal > 0 && sinal < n.valor!)) throw new ErroApi(0, t.proposta.sinalErrado)
    // Passou da meia-noite: termina no outro dia
    const fim = termina <= comeca ? chave(somaDias(new Date(`${dados.dia}T12:00`), 1)) : dados.dia
    await api('POST', `/negociacoes/${n.id}/show`, { inicio: `${dados.dia}T${comeca}`, fim: `${fim}T${termina}`, local: dados.local, avisar: 'avisar' in dados, lancar: lanca && lancar, sinal })
    void memoria.invalidateQueries()
    aoFechar()
  }

  return (
    <Janela titulo={t.negociacoes.criarShow} aoFechar={aoFechar}>
      <Formulario botao={t.negociacoes.criarShow} enviar={enviar}>
        <p className="text-wrap break-words"><b>{n.titulo}</b> {t.negociacoes.criarShowTexto}</p>
        <CampoData rotulo={t.agenda.dia} name="dia" inicial={n.dia} />
        <div className="grid grid-cols-2 gap-3">
          <CampoHora rotulo={t.agenda.comeca} valor={comeca} aoMudar={setComeca} />
          <CampoHora rotulo={t.agenda.termina} valor={termina} aoMudar={setTermina} />
        </div>
        <Campo rotulo={t.agenda.local} name="local" required={false} maxLength={255} />
        <Marca rotulo={t.negociacoes.avisar} name="avisar" defaultChecked />
        {lanca && (
          <>
            <Marca rotulo={`${t.negociacoes.lancar} ${reais(n.valor!, idioma)}`} checked={lancar} onChange={(e) => setLancar(e.target.checked)} />
            {lancar && <Campo rotulo={t.proposta.sinal} name="sinal" inputMode="numeric" required={false} mascara={(texto) => mascara(texto, idioma)} placeholder={t.dataHora.opcional} dica={t.negociacoes.sinalDica} />}
          </>
        )}
      </Formulario>
    </Janela>
  )
}
