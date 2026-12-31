import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { agora, chave, diaDe, diaPorExtenso, nomeDoEvento, somaDias } from '../agenda/datas'
import { enviaArquivo } from '../api/arquivos'
import { api, ErroApi, type Agenda, type Lancamento } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Anexos, CampoArquivo } from '../componentes/Arquivos'
import { CampoData } from '../componentes/DataHora'
import { Escolha } from '../componentes/Escolha'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario } from '../componentes/Formulario'
import { Opcoes } from '../componentes/Opcoes'
import { Janela } from '../componentes/Janela'
import { usePreferencias } from '../preferencias/contexto'
import { categoriaNoIdioma, categoriaOriginal, corDaCategoria, doFormulario } from './cores'
import { leValor, mascara, paraCampo } from './dinheiro'

const estiloCategoria = 'flex min-h-11 items-center gap-2 rounded-lg bg-aba px-4 font-semibold transition-colors aria-pressed:bg-botao aria-pressed:text-botao-tinta'

type Props = { bandaId: number; lancamento?: Lancamento; evento?: Lancamento['evento']; aoExcluir?: (lancamento: Lancamento) => void; aoFechar: () => void }

export function FormularioLancamento({ bandaId, lancamento, evento = lancamento?.evento, aoExcluir, aoFechar }: Props) {
  const { t, idioma } = usePreferencias()
  // Se só o envio do comprovante falhar, tentar de novo não lança outra vez
  const [salvo, setSalvo] = useState(lancamento)
  // Se a resposta se perder, o servidor reconhece o mesmo pedido e não lança outra vez
  const [pedido] = useState(() => crypto.randomUUID())
  const [temArquivo, setTemArquivo] = useState(false)
  const [valor, setValor] = useState(lancamento ? mascara(lancamento.valor.toFixed(2), idioma) : '')
  const [status, setStatus] = useState(lancamento?.status ?? 'PAGO')
  const [categoria, setCategoria] = useState(() => {
    if (!lancamento) return evento ? doFormulario[0] : ''
    const original = categoriaOriginal(lancamento.categoria)
    return doFormulario.includes(original) ? original : lancamento.categoria
  })
  const [outra, setOutra] = useState(categoria !== '' && !doFormulario.includes(categoria))
  const [tipo, setTipo] = useState(lancamento?.tipo ?? 'RECEITA')
  const [hoje] = useState(() => diaDe(agora()))
  const perto = (dias: number) => chave(somaDias(new Date(`${hoje}T12:00`), dias))
  const { dados } = useBusca<Agenda>(`/eventos/banda/${bandaId}?de=${perto(-180)}&ate=${perto(540)}`)
  const shows = (dados?.eventos ?? []).filter((e) => e.tipo === 'SHOW' && e.id !== evento?.id)
  const nome = (e: NonNullable<Props['evento']>) => `${nomeDoEvento(e, t)}, ${diaPorExtenso(e.inicio, idioma)}`

  return (
    <Janela larga titulo={lancamento ? t.agenda.editar : t.caixa.lancar} aoFechar={aoFechar}>
      <Formulario duas
        botao={t.agenda.salvar}
        enviar={async ({ eventoId, arquivo, ...dados }) => {
          const numero = leValor(valor)
          if (!(numero > 0)) throw new ErroApi(0, t.caixa.valorErrado)
          const corpo = { ...dados, categoria: categoriaOriginal(categoria.trim()), tipo, valor: numero, status, eventoId: Number(eventoId) }
          const novo = await (salvo ? api<Lancamento>('PUT', `/financeiro/${salvo.id}`, corpo) : api<Lancamento>('POST', `/financeiro/banda/${bandaId}`, { ...corpo, pedido }))
          setSalvo(novo)
          try {
            if (temArquivo) await enviaArquivo('COMPROVANTE', novo.id, arquivo as unknown as File, t.foto.naoAbriu)
          } finally {
            void memoria.invalidateQueries()
          }
          aoFechar()
        }}
      >
        <Escolha rotulo={t.agenda.tipo} atual={tipo} opcoes={[['RECEITA', t.caixa.tipos.RECEITA], ['DESPESA', t.caixa.tipos.DESPESA]]} aoEscolher={setTipo} />
        <div className="md:row-span-2"><Campo
          data-foco
          rotulo={`${t.caixa.valor} (R$)`}
          inputMode="numeric"
          autoComplete="off"
          placeholder={paraCampo(0, idioma)}
          className="!h-20 text-[2.25rem] font-extrabold tracking-tight"
          value={valor}
          onChange={(e) => setValor(mascara(e.target.value, idioma))}
        /></div>
        <Escolha
          rotulo={t.repertorio.situacao}
          atual={status}
          opcoes={tipo === 'RECEITA' ? [['PAGO', t.caixa.jaRecebi], ['PENDENTE', t.caixa.vouReceber]] : [['PAGO', t.caixa.jaPaguei], ['PENDENTE', t.caixa.vouPagar]]}
          aoEscolher={setStatus}
        />
        <div className="grid grid-cols-2 gap-3">
          <CampoData rotulo={t.agenda.dia} name="dataTransacao" inicial={lancamento?.dataTransacao ?? (evento ? diaDe(evento.inicio) : hoje)} />
          <Opcoes
            rotulo={t.caixa.show}
            name="eventoId"
            inicial={String(evento?.id ?? 0)}
            itens={[{ valor: '0', nome: t.caixa.nenhum }, ...[...(evento ? [evento] : []), ...shows].map((e) => ({ valor: String(e.id), nome: nome(e) }))]}
          />
        </div>
        <Campo rotulo={t.caixa.descricao} name="descricao" required={false} maxLength={255} defaultValue={lancamento?.descricao ?? ''} />
        <fieldset className="min-w-0">
          <legend className="mb-2 font-semibold">{t.caixa.categoria}</legend>
          <div className="flex flex-wrap gap-2">
            {doFormulario.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={!outra && c === categoria}
                className={estiloCategoria}
                onClick={() => {
                  setCategoria(c)
                  setOutra(false)
                }}
              >
                <i className="size-3 rounded-full" style={{ background: corDaCategoria(c) }} /> {categoriaNoIdioma(c, idioma)}
              </button>
            ))}
            <button
              type="button"
              aria-pressed={outra}
              className={estiloCategoria}
              onClick={() => {
                if (!outra) setCategoria('')
                setOutra(true)
              }}
            >
              <i className="size-3 rounded-full bg-suave" /> {t.caixa.outra}
            </button>
          </div>
          {outra ? (
            <div className="mt-3"><Campo rotulo={t.caixa.qualCategoria} name="categoria" maxLength={100} autoComplete="off" value={categoria} onChange={(e) => setCategoria(e.target.value)} /></div>
          ) : (
            <input className="sr-only" inputMode="none" tabIndex={-1} aria-hidden="true" required name="categoria" value={categoria} onChange={() => {}} />
          )}
        </fieldset>
        {!lancamento && <CampoArquivo comprovante rotulo={t.caixa.comprovante} required={false} aoEscolher={setTemArquivo} />}
      </Formulario>
      {lancamento && aoExcluir && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 lg:hidden">
          <Anexos inteiro comprovante arquivos={lancamento.arquivos} dono={lancamento.id} alvo={lancamento.descricao || lancamento.categoria} />
          <button type="button" className={`${estiloLeve} !px-3 text-erro-tinta`} onClick={() => aoExcluir(lancamento)}><Trash2 size={18} /> {t.agenda.excluir}</button>
        </div>
      )}
    </Janela>
  )
}
