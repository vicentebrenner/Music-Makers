import { Check, FileText, MessageCircle, Wallet } from 'lucide-react'
import { useState } from 'react'
import { agora, diaDe } from '../agenda/datas'
import { api, ErroApi, type DadosCache, type Evento, type Negociacao } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { leValor, mascara, paraCampo, reais, reparte } from '../caixa/dinheiro'
import { FormularioLancamento } from '../caixa/FormularioLancamento'
import { Erro } from '../componentes/Aviso'
import { estiloBotao, estiloCaixinha, estiloCampo, estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { linkDoWhatsApp } from '../publico/linkContato'
import { JanelaProposta } from './Proposta'

export function Cache({ evento, bandaId }: { evento: Evento; bandaId: number }) {
  const { t, idioma } = usePreferencias()
  const caminho = `/eventos/${evento.id}/cache`
  const { dados } = useBusca<DadosCache>(caminho)
  const { bandas } = useBanda()
  const negocia = bandas.find((b) => b.banda.id === bandaId)?.modulos.includes('negociacoes')
  const { dados: negociacoes } = useBusca<Negociacao[]>(negocia ? `/negociacoes/banda/${bandaId}` : null)
  const negocio = negociacoes?.find((n) => n.eventoId === evento.id && (n.contratante || n.telefone))
  const [dividindo, setDividindo] = useState(false)
  const [lancando, setLancando] = useState(false)
  const [propondo, setPropondo] = useState(false)
  const [erro, setErro] = useState('')
  if (!dados || (!dados.podeEditar && dados.partes.length === 0 && !negocio)) return null
  const { podeEditar, partes } = dados

  // Pago antes do show, conta no dia em que saiu
  const [hoje, dia] = [diaDe(agora()), diaDe(evento.inicio)]
  const paga = async (id: number, pago: boolean) => {
    setErro('')
    await api('PUT', `/financeiro/${id}`, { status: pago ? 'PAGO' : 'PENDENTE', dataTransacao: pago && hoje < dia ? hoje : dia }).catch(() => setErro(t.formulario.semConexao))
    void memoria.invalidateQueries()
  }

  // Sem nada lançado, um R$ 0,00 grande só confunde
  const vazio = !dados.entrou && !dados.gastos && partes.length === 0
  return (
    <section className="rounded-xl bg-aba p-5">
      <h2 className="text-2xl">{negocio ? t.show.contratante : podeEditar ? t.show.cache : t.show.minhaParte}</h2>
      {negocio && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="min-w-0 flex-1 basis-32 wrap-anywhere">{negocio.contratante && <b className="block">{negocio.contratante}</b>}{negocio.telefone && <span className="block whitespace-nowrap text-suave">{negocio.telefone}</span>}</p>
          {negocio.telefone && <a className={`${estiloLeve} bg-fundo`} href={linkDoWhatsApp(negocio.telefone)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> WhatsApp</a>}
        </div>
      )}
      {podeEditar && !vazio && (
        <>
          <strong className="mt-3 block text-[clamp(1.5rem,9vw,2.25rem)] leading-none font-extrabold tracking-tight">{reais(dados.entrou!, idioma)}</strong>
          <p className="mt-2 text-[15px] text-suave">{t.show.gastos} {reais(dados.gastos!, idioma)}</p>
        </>
      )}
      <ul className="mt-3 grid empty:hidden">
        {partes.map((p) => (
          <li key={p.lancamentoId} className="flex min-h-14 items-center gap-3">
            <span className="min-w-0 flex-1">
              {podeEditar && <span className="block truncate">{p.nome}</span>}
              <b>{reais(p.valor, idioma)}</b>
            </span>
            {podeEditar ? (
              <button
                aria-pressed={p.pago}
                aria-label={`${p.pago ? t.caixa.situacoes.PAGO : t.caixa.aPagar}: ${p.nome}`}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-fundo px-4 font-bold transition-colors aria-pressed:bg-(--t-selo) aria-pressed:text-(--t-selo-tinta)"
                onClick={() => paga(p.lancamentoId, !p.pago)}
              >
                {p.pago && <Check size={18} />} {p.pago ? t.caixa.situacoes.PAGO : t.caixa.aPagar}
              </button>
            ) : (
              <span>{p.pago ? t.show.jaRecebeu : t.caixa.aReceber}</span>
            )}
          </li>
        ))}
      </ul>
      <Erro texto={erro} />
      {podeEditar && (
        <div className="mt-4 grid gap-2">
          {!vazio && <button className={`${estiloBotao} justify-center`} onClick={() => setDividindo(true)}>{partes.length ? t.show.refazer : t.show.dividir}</button>}
          <button className={`${estiloLeve} min-h-12 bg-fundo`} onClick={() => setLancando(true)}><Wallet size={18} /> {vazio ? t.show.lancarCache : t.show.lancar}</button>
          <button className={`${estiloLeve} min-h-12 bg-fundo`} onClick={() => setPropondo(true)}><FileText size={18} /> {t.proposta.abrir}</button>
        </div>
      )}
      {lancando && <FormularioLancamento bandaId={bandaId} evento={evento} aoFechar={() => setLancando(false)} />}
      {propondo && <JanelaProposta evento={evento} aoFechar={() => setPropondo(false)} />}
      {dividindo && <Dividir caminho={caminho} dados={dados} aoFechar={() => setDividindo(false)} />}
    </section>
  )
}

function Dividir({ caminho, dados, aoFechar }: { caminho: string; dados: DadosCache; aoFechar: () => void }) {
  const { t, idioma } = usePreferencias()
  const pagos = dados.partes.filter((p) => p.pago)
  const pendentes = dados.partes.filter((p) => !p.pago)
  const pessoas = dados.pessoas!.filter((p) => !pagos.some((pago) => pago.usuarioId === p.usuarioId))
  const jaPago = pagos.reduce((soma, p) => soma + p.valor, 0)
  const divide = (total: number, quem: number[]) => {
    const valores = reparte(total > 0 ? total : 0, quem.length)
    return Object.fromEntries(quem.map((id, i) => [id, paraCampo(valores[i], idioma)]))
  }

  const [total, setTotal] = useState(() =>
    paraCampo(pendentes.length ? pendentes.reduce((soma, p) => soma + p.valor, 0) : Math.max(0, dados.entrou! - dados.gastos! - jaPago), idioma),
  )
  // Quem está no objeto participa
  const [valores, setValores] = useState<Record<number, string>>(() =>
    pendentes.length ? Object.fromEntries(pendentes.map((p) => [p.usuarioId, paraCampo(p.valor, idioma)])) : divide(leValor(total), pessoas.map((p) => p.usuarioId)),
  )
  const dentro = pessoas.map((p) => p.usuarioId).filter((id) => id in valores)
  const soma = dentro.reduce((s, id) => s + (leValor(valores[id]) || 0), 0)
  const diferenca = Math.round((leValor(total) - soma) * 100) / 100
  // O campo do total pode ter sido mudado para mais do que o show rendeu
  const alemDoCache = Math.round((soma + jaPago - dados.entrou!) * 100) / 100
  const passa = diferenca < 0 || (dados.entrou! > 0 && alemDoCache > 0)

  return (
    <Janela titulo={t.show.dividir} aoFechar={aoFechar}>
      <Formulario
        botao={passa ? t.show.salvarAssim : t.agenda.salvar}
        enviar={async () => {
          const partes = dentro.map((usuarioId) => ({ usuarioId, valor: leValor(valores[usuarioId]) }))
          if (partes.some(({ valor }) => !(valor > 0))) throw new ErroApi(0, t.show.parteErrada)
          await api('PUT', caminho, { partes })
          void memoria.invalidateQueries()
          aoFechar()
        }}
      >
        <Campo
          rotulo={t.show.quanto}
          inputMode="numeric"
          mascara={(texto) => mascara(texto, idioma)}
          value={total}
          onChange={(e) => {
            setTotal(e.target.value)
            setValores(divide(leValor(e.target.value), dentro))
          }}
        />
        {pagos.length > 0 && <p className="text-[15px] text-wrap text-suave">{t.show.jaPagos}: {pagos.map((p) => p.nome).join(', ')}.</p>}
        <ul className="grid grid-cols-1 gap-2">
          {pessoas.map(({ usuarioId, nome }) => {
            const participa = usuarioId in valores
            return (
              <li key={usuarioId} className="flex min-h-13 items-center gap-3">
                <label className="flex min-w-0 flex-1 items-center gap-3 font-semibold">
                  <input
                    type="checkbox"
                    className={estiloCaixinha}
                    checked={participa}
                    onChange={() => setValores(divide(leValor(total), participa ? dentro.filter((id) => id !== usuarioId) : [...dentro, usuarioId]))}
                  />
                  <span className="truncate">{nome}</span>
                </label>
                {participa && (
                  <input
                    aria-label={`${t.caixa.valor}: ${nome}`}
                    inputMode="numeric"
                    className={`${estiloCampo} !w-32 text-right tabular-nums`}
                    value={valores[usuarioId]}
                    onChange={(e) => setValores({ ...valores, [usuarioId]: mascara(e.target.value, idioma) })}
                  />
                )}
              </li>
            )
          })}
        </ul>
        {(passa || diferenca > 0) && (
          <p role="status" className={`rounded-lg px-4 py-3 ${passa ? 'bg-erro text-erro-tinta' : 'bg-(--t-selo) text-(--t-selo-tinta)'}`}>
            {!passa ? t.show.sobra : diferenca < 0 ? t.show.passa : t.show.passaCache} {reais(passa && diferenca >= 0 ? alemDoCache : Math.abs(diferenca), idioma)}.
          </p>
        )}
      </Formulario>
    </Janela>
  )
}
