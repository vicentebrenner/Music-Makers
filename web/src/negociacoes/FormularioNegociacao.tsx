import { useState } from 'react'
import { api, ErroApi, type Agenda, type Negociacao } from '../api/cliente'
import { buscaSeMudou, memoria, useBusca } from '../api/useBusca'
import { leValor, mascara, paraCampo } from '../caixa/dinheiro'
import { CampoData } from '../componentes/DataHora'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { TELEFONE, telefone } from '../componentes/mascaras'
import { usePreferencias } from '../preferencias/contexto'
import { seguraData } from './etapas'

export function FormularioNegociacao({ bandaId, negociacao: n, todas, aoFechar }: { bandaId: number; negociacao?: Negociacao; todas: Negociacao[]; aoFechar: () => void }) {
  const { t, idioma } = usePreferencias()
  const [dia, setDia] = useState(n?.dia ?? '')
  const { dados: agenda } = useBusca<Agenda>(dia ? `/eventos/banda/${bandaId}?de=${dia}&ate=${dia}` : null)
  const ocupada = dia && (agenda?.eventos.some((e) => e.id !== n?.eventoId) || todas.some((o) => o.id !== n?.id && o.dia === dia && seguraData(o)))

  const enviar = async ({ valor, dia, proximoEm, ...campos }: Record<string, string>) => {
    const numero = valor ? leValor(valor) : null
    if (numero !== null && !(numero > 0)) throw new ErroApi(0, t.caixa.valorErrado)
    await api(n ? 'PUT' : 'POST', n ? `/negociacoes/${n.id}` : `/negociacoes/banda/${bandaId}`, { ...campos, valor: numero, dia: dia || null, proximoEm: proximoEm || null, versao: n?.versao }).catch(buscaSeMudou)
    void memoria.invalidateQueries()
    aoFechar()
  }

  return (
    <Janela larga titulo={n ? t.negociacoes.editar : t.negociacoes.nova} aoFechar={aoFechar}>
      <Formulario duas botao={t.agenda.salvar} enviar={enviar}>
        <Campo rotulo={t.negociacoes.local} name="titulo" defaultValue={n?.titulo} maxLength={150} />
        <Campo rotulo={t.proposta.contratante} name="contratante" defaultValue={n?.contratante ?? ''} required={false} maxLength={150} />
        <Campo rotulo={t.negociacoes.telefone} name="telefone" type="tel" defaultValue={n?.telefone ?? ''} required={false} mascara={telefone} pattern={TELEFONE} placeholder="(00) 00000-0000" />
        <div className="grid grid-cols-2 gap-3">
          <CampoData opcional rotulo={t.negociacoes.data} name="dia" inicial={n?.dia} aoMudar={setDia} />
          <Campo rotulo={t.caixa.valor} name="valor" inputMode="numeric" required={false} defaultValue={n?.valor ? mascara(paraCampo(n.valor, idioma), idioma) : ''} mascara={(texto) => mascara(texto, idioma)} placeholder={paraCampo(0, idioma)} />
          <p role="status" className="col-span-full font-semibold text-erro-tinta empty:hidden">{ocupada && t.negociacoes.ocupadaTexto}</p>
        </div>
        <Campo rotulo={t.negociacoes.proximoOpcional} name="proximoPasso" defaultValue={n?.proximoPasso ?? ''} required={false} maxLength={150} placeholder={t.negociacoes.exemploPasso} />
        <CampoData opcional rotulo={t.negociacoes.proximoEm} name="proximoEm" inicial={n?.proximoEm} />
        <div className="md:col-span-full"><Texto rotulo={t.negociacoes.anotacoesOpcional} name="anotacoes" defaultValue={n?.anotacoes ?? ''} maxLength={3000} /></div>
      </Formulario>
    </Janela>
  )
}
