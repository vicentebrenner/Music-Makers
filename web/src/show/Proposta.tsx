import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { agora, chave, diaDe, diaPorExtenso, hora, horario, nomeDoEvento, somaDias } from '../agenda/datas'
import { ErroApi, type Agenda, type DadosCache, type Evento, type Negociacao } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { leValor, mascara, paraCampo, reais } from '../caixa/dinheiro'
import { CampoData, CampoHora } from '../componentes/DataHora'
import { Escolha } from '../componentes/Escolha'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Opcoes } from '../componentes/Opcoes'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'
import { corDoPapel } from '../preferencias/useCor'
import { entrega } from './entrega'
import { extenso } from './extenso'

// Só para quem cuida do dinheiro da banda ou negocia: do cartão, já vem preenchida. No Financeiro abre sem show: dá para escolher um ou preencher à mão
export function JanelaProposta({ evento: doShow, negociacao, aoFechar }: { evento?: Evento; negociacao?: Negociacao; aoFechar: () => void }) {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { banda: atual, bandas } = useBanda()
  const { banda, gestor } = bandas.find((b) => b.banda.id === doShow?.bandaId) ?? atual!
  const [hoje] = useState(() => diaDe(agora()))
  const perto = (dias: number) => chave(somaDias(new Date(`${hoje}T12:00`), dias))
  const { dados: agenda } = useBusca<Agenda>(doShow || negociacao ? null : `/eventos/banda/${banda.id}?de=${perto(-180)}&ate=${perto(540)}`)
  const shows = agenda?.eventos.filter((e) => e.tipo === 'SHOW') ?? []
  const [escolhido, setEscolhido] = useState('0')
  const evento = doShow ?? shows.find((e) => String(e.id) === escolhido)
  const { dados: cache } = useBusca<DadosCache>(evento ? `/eventos/${evento.id}/cache` : null)
  const [tipo, setTipo] = useState<'proposta' | 'recibo'>(doShow && doShow.fim <= agora() ? 'recibo' : 'proposta')
  const recibo = tipo === 'recibo'
  // Começa com o que já foi lançado para o show
  const [digitado, setDigitado] = useState<string>()
  const valor = digitado ?? (cache?.entrou || negociacao?.valor ? mascara(paraCampo(cache?.entrou || negociacao!.valor!, idioma), idioma) : '')
  const [comeca, setComeca] = useState('')
  const [termina, setTermina] = useState('')
  // O celular só deixa compartilhar logo depois do toque: o código do PDF já vem antes
  useEffect(() => void import('./pdf').catch(() => {}), [])

  const enviar = async (campos: Record<string, string>) => {
    const { quem, dados, texto, recebe, documento, numero, validade, sinal, pagamento, nome, dia, local } = Object.fromEntries(Object.entries(campos).map(([k, v]) => [k, String(v).trim()]))
    const p = t.proposta
    const total = leValor(valor)
    const entrada = sinal ? leValor(sinal) : 0
    if (!evento && !dia) throw new ErroApi(0, t.negociacoes.semDia)
    if (!(total > 0)) throw new ErroApi(0, t.caixa.valorErrado)
    if (!recibo && sinal && !(entrada > 0 && entrada < total)) throw new ErroApi(0, p.sinalErrado)
    const longa = (data: string) => new Intl.DateTimeFormat(idioma, { dateStyle: 'long' }).format(new Date(`${diaDe(data)}T12:00`))
    const quando = evento ? diaDe(evento.inicio) : dia
    const inicio = evento ? evento.inicio.slice(11, 16) : comeca
    const fim = evento ? evento.fim.slice(11, 16) : termina
    const onde = evento ? evento.local : local
    const { fazPdf } = await import('./pdf')
    const bytes = await fazPdf({
      banda: { nome: banda.nome, detalhe: [banda.generoMusical, [banda.cidade, banda.estado].filter(Boolean).join(', ')].filter(Boolean).join(' · '), contato: banda.contato ?? '', foto: banda.foto },
      cor: corDoPapel(banda.cor),
      tipo: recibo ? p.recibo : p.proposta,
      canto: [numero && `${p.numeroCurto} ${numero}`, longa(hoje), !recibo && validade && `${p.valida} ${longa(validade)}`].filter((l) => l) as string[],
      titulo: recibo ? p.tituloRecibo : p.titulo,
      destinatario: !recibo && quem ? [`${p.para} ${quem}`, dados].filter(Boolean) : undefined,
      declaracao: recibo ? p.recebemos.replace('{quem}', () => [quem, dados].filter(Boolean).join(', ')).replace('{valor}', () => `${reais(total, idioma)} (${extenso(total, idioma)})`) : undefined,
      valor: [recibo ? p.valorRecebido : p.cache, reais(total, idioma)],
      aoLado: ([
        [`${p.sinal}:`, !recibo && entrada ? reais(entrada, idioma) : ''],
        [`${p.restante}:`, !recibo && entrada ? reais(total - entrada, idioma) : ''],
      ] as [string, string][]).filter(([, escrito]) => escrito),
      linhas: ([
        [p.evento, evento ? nomeDoEvento(evento, t) : nome],
        [p.data, `${diaPorExtenso(quando, idioma)}${idioma === 'en' ? ',' : ' de'} ${quando.slice(0, 4)}`],
        [p.horario, inicio && (fim ? `${horario(inicio, idioma)} ${p.ate} ${horario(fim, idioma)} (${duracao(inicio, fim)})` : horario(inicio, idioma))],
        [p.local, onde ?? ''],
        [p.pagamento, pagamento],
      ] as [string, string][]).filter(([, escrito]) => escrito),
      textos: ([[recibo ? p.observacao : p.condicoes, texto], [p.sobre, recibo ? '' : (banda.descricao ?? '').replace(/\s+/g, ' ')]] as [string, string][]).filter(([, escrito]) => escrito),
      assinam: recibo ? [[recebe, documento, banda.nome].filter(Boolean)] : [[banda.nome], [quem || p.contratanteCurto]],
      pagina: p.pagina,
    })
    const arquivo = `${recibo ? p.recibo : p.proposta} - ${banda.nome} - ${quando}.pdf`.replace(/[\\/:*?"<>|]/g, '')
    if (await entrega(new File([bytes as BlobPart], arquivo, { type: 'application/pdf' }))) aoFechar()
  }

  return (
    <Janela larga titulo={t.proposta.abrir} aoFechar={aoFechar}>
      <Formulario duas tres botao={t.proposta.gerar} enviar={enviar}>
        <Escolha rotulo={t.proposta.abrir} atual={tipo} opcoes={[['proposta', t.proposta.proposta], ['recibo', t.proposta.recibo]]} aoEscolher={setTipo} />
        {!doShow && !negociacao && (
          <Opcoes
            rotulo={t.caixa.show}
            valor={escolhido}
            aoMudar={setEscolhido}
            itens={[{ valor: '0', nome: t.proposta.semShow }, ...shows.map((e) => ({ valor: String(e.id), nome: `${nomeDoEvento(e, t)}, ${diaPorExtenso(e.inicio, idioma)}, ${hora(e.inicio, idioma)}` }))]}
          />
        )}
        {!evento && (
          <>
            <Campo rotulo={t.proposta.nomeEvento} name="nome" defaultValue={negociacao?.titulo} maxLength={150} />
            <CampoData rotulo={t.agenda.dia} name="dia" inicial={negociacao ? negociacao.dia : hoje} />
            <div className="grid grid-cols-2 gap-3">
              <CampoHora opcional rotulo={t.agenda.comeca} valor={comeca} aoMudar={setComeca} />
              <CampoHora opcional rotulo={t.agenda.termina} valor={termina} aoMudar={setTermina} />
            </div>
            <Campo rotulo={t.proposta.localOpcional} name="local" required={false} maxLength={255} />
          </>
        )}
        <Campo rotulo={recibo ? t.proposta.quemPagou : t.proposta.contratante} name="quem" defaultValue={negociacao?.contratante ?? ''} required={recibo} maxLength={150} />
        <Campo rotulo={t.proposta.dados} name="dados" required={false} maxLength={150} />
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo={t.caixa.valor} inputMode="numeric" mascara={(texto) => mascara(texto, idioma)} placeholder={paraCampo(0, idioma)} value={valor} onChange={(e) => setDigitado(e.target.value)} />
          {recibo
            ? <Campo rotulo={t.proposta.numero} name="numero" required={false} maxLength={20} />
            : <Campo rotulo={t.proposta.sinal} name="sinal" inputMode="numeric" required={false} mascara={(texto) => mascara(texto, idioma)} placeholder={t.dataHora.opcional} />}
        </div>
        <Campo rotulo={t.proposta.pagamentoOpcional} name="pagamento" required={false} maxLength={150} placeholder={t.proposta.exemploPagamento} />
        {recibo ? (
          <>
            <Campo rotulo={t.proposta.recebe} name="recebe" defaultValue={usuario!.nome} maxLength={150} />
            <Campo rotulo={t.proposta.documento} name="documento" required={false} maxLength={30} placeholder={t.dataHora.opcional} />
          </>
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:contents">
            <Campo rotulo={t.proposta.numero} name="numero" required={false} maxLength={20} placeholder={t.dataHora.opcional} />
            <CampoData opcional rotulo={t.proposta.validade} name="validade" min={hoje} />
          </div>
        )}
        <div className="lg:col-span-2 lg:[&_textarea]:min-h-20"><Texto key={tipo} rotulo={recibo ? t.proposta.observacaoOpcional : t.proposta.condicoesOpcional} name="texto" maxLength={1000} placeholder={recibo ? '' : t.proposta.exemplo} /></div>
        <p className="text-[15px] text-wrap text-suave">{t.proposta.dica}</p>
        {!banda.contato && <p className="text-[15px] text-wrap"><b>{t.proposta.semContato}</b> {gestor && <Link className="font-semibold underline" to="/banda">{t.proposta.porContato}</Link>}</p>}
        {evento && !evento.local && <p className="text-[15px] text-wrap"><b>{t.proposta.semLocal}</b></p>}
      </Formulario>
    </Janela>
  )
}

// "2 h", "1 h 30 min". Passou da meia-noite: conta até o outro dia
function duracao(inicio: string, fim: string) {
  const [a, b] = [inicio, fim].map((h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3)))
  const minutos = (b - a + 1440) % 1440 || 1440
  return [minutos >= 60 && `${Math.floor(minutos / 60)} h`, minutos % 60 && `${minutos % 60} min`].filter(Boolean).join(' ')
}
