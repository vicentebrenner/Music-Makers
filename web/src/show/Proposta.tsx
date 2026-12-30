import { FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { agora, diaDe, hora, nomeDoEvento } from '../agenda/datas'
import { ErroApi, type DadosCache, type Evento } from '../api/cliente'
import { useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { leValor, mascara, paraCampo, reais } from '../caixa/dinheiro'
import { Escolha } from '../componentes/Escolha'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

// Só para quem cuida do dinheiro da banda
export function Proposta({ evento }: { evento: Evento }) {
  const { t } = usePreferencias()
  const { dados } = useBusca<DadosCache>(`/eventos/${evento.id}/cache`)
  const [aberta, setAberta] = useState(false)
  if (!dados?.podeEditar) return null
  return (
    <>
      <button className={`${estiloLeve} min-h-14 w-full bg-aba`} onClick={() => setAberta(true)}><FileText size={19} /> {t.proposta.abrir}</button>
      {aberta && <JanelaProposta evento={evento} entrou={dados.entrou} aoFechar={() => setAberta(false)} />}
    </>
  )
}

async function entrega(arquivo: File) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] })
      return true
    } catch (e) {
      // Desistiu de mandar: a janela continua aberta. Outro erro: baixa
      if ((e as Error).name === 'AbortError') return false
    }
  }
  const url = URL.createObjectURL(arquivo)
  Object.assign(document.createElement('a'), { href: url, download: arquivo.name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}

function JanelaProposta({ evento, entrou, aoFechar }: { evento: Evento; entrou: number | null; aoFechar: () => void }) {
  const { t, idioma } = usePreferencias()
  const { usuario } = useSessao()
  const { bandas } = useBanda()
  const banda = bandas.find((b) => b.banda.id === evento.bandaId)!.banda
  const [tipo, setTipo] = useState<'proposta' | 'recibo'>(evento.fim <= agora() ? 'recibo' : 'proposta')
  const recibo = tipo === 'recibo'
  const [valor, setValor] = useState(entrou ? mascara(paraCampo(entrou, idioma), idioma) : '')
  // O celular só deixa compartilhar logo depois do toque: o código do PDF já vem antes
  useEffect(() => void import('./pdf').catch(() => {}), [])

  const enviar = async ({ quem, texto, recebe, documento }: Record<string, string>) => {
    const numero = leValor(valor)
    if (!(numero > 0)) throw new ErroApi(0, t.caixa.valorErrado)
    const p = t.proposta
    const dia = (data: string) => new Intl.DateTimeFormat(idioma, { dateStyle: 'long' }).format(new Date(`${diaDe(data)}T12:00`))
    const show = nomeDoEvento(evento, t)
    const { fazPdf } = await import('./pdf')
    const bytes = await fazPdf({
      banda: { nome: banda.nome, detalhe: [banda.generoMusical, [banda.cidade, banda.estado].filter(Boolean).join(', ')].filter(Boolean).join(' · '), contato: banda.contato ?? '', foto: banda.foto },
      titulo: recibo ? p.recibo : p.titulo,
      emitido: dia(agora()),
      destinatario: !recibo && quem.trim() ? `${p.para} ${quem.trim()}` : undefined,
      declaracao: recibo ? p.recebemos.replace('{quem}', () => quem.trim()).replace('{valor}', () => reais(numero, idioma)) : undefined,
      valor: [recibo ? p.valorRecebido : p.cache, reais(numero, idioma)],
      linhas: [
        [t.agenda.tipos.SHOW, show],
        [p.data, dia(evento.inicio)],
        [p.horario, `${hora(evento.inicio, idioma)} ${p.ate} ${hora(evento.fim, idioma)}`],
        ...(evento.local ? [[p.local, evento.local] as [string, string]] : []),
      ],
      textos: ([[recibo ? p.observacao : p.condicoes, texto], [p.sobre, recibo ? '' : (banda.descricao ?? '')]] as [string, string][]).filter(([, escrito]) => escrito.trim()),
      assina: recibo ? [recebe, documento].filter((l) => l.trim()) : undefined,
    })
    const nome = `${recibo ? p.recibo : p.proposta} - ${banda.nome} - ${diaDe(evento.inicio)}.pdf`.replace(/[\\/:*?"<>|]/g, '')
    if (await entrega(new File([bytes as BlobPart], nome, { type: 'application/pdf' }))) aoFechar()
  }

  return (
    <Janela larga titulo={t.proposta.abrir} aoFechar={aoFechar}>
      <Formulario duas botao={t.proposta.gerar} enviar={enviar}>
        <Escolha rotulo={t.proposta.abrir} atual={tipo} opcoes={[['proposta', t.proposta.proposta], ['recibo', t.proposta.recibo]]} aoEscolher={setTipo} />
        <Campo rotulo={recibo ? t.proposta.quemPagou : t.proposta.contratante} name="quem" required={recibo} maxLength={150} />
        <Campo rotulo={t.caixa.valor} inputMode="numeric" mascara={(texto) => mascara(texto, idioma)} placeholder={paraCampo(0, idioma)} value={valor} onChange={(e) => setValor(e.target.value)} />
        {recibo && (
          <>
            <Campo rotulo={t.proposta.recebe} name="recebe" defaultValue={usuario!.nome} maxLength={150} />
            <Campo rotulo={t.proposta.documento} name="documento" required={false} maxLength={30} />
          </>
        )}
        <Texto key={tipo} rotulo={recibo ? t.proposta.observacaoOpcional : t.proposta.condicoesOpcional} name="texto" maxLength={1000} placeholder={recibo ? '' : t.proposta.exemplo} />
        <p className="text-[15px] text-wrap text-suave">{t.proposta.dica}</p>
      </Formulario>
    </Janela>
  )
}
