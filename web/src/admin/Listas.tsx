import { Ban, Download, ExternalLink, LogOut, MailCheck, Monitor, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { agora, diaDe } from '../agenda/datas'
import { api, tenta } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { baixaCsv } from '../caixa/dinheiro'
import { Menu, type AcaoDoItem } from '../componentes/Acoes'
import { estiloContorno } from '../componentes/estilos'
import { Acao, type Pedido } from './Acao'
import { botao, TIPOS } from './comum'
import { OQueFaz } from './OQueFaz'
import { bloqueia, suspende } from './pedidos'
import { Datas, Lista } from './Lista'
import { numero } from './numero'

type Conta = {
  id: number
  nome: string
  email: string
  tipo: 'GESTOR' | 'MUSICO'
  confirmada: boolean
  suspensa: boolean
  admin: boolean
  cadastro: string
  ultimoAcesso: string | null
  celular: boolean
  computador: boolean
  instalado: boolean
  bandas: string[]
}
type Publico = { tipo: 'MUSICO' | 'BANDA' | 'VAGA'; id: number; nome: string; detalhe: string | null; caminho: string; bloqueada: boolean }
type Banda = {
  id: number
  nome: string
  cidade: string | null
  estado: string | null
  criadaEm: string | null
  ultimaMudanca: string | null
  integrantes: number
  eventos: number
  musicas: number
  lancamentos: number
  vagas: number
}

const data = (dia: string) => diaDe(dia).split('-').reverse().join('/')
const dataDe = (instante: string) => data(agora(instante))
const conta = (n: number, um: string, varios: string) => `${numero(n)} ${n === 1 ? um : varios}`

const selo = 'mt-2 mr-2 inline-block rounded-lg bg-erro px-3 py-0.5 text-[15px] font-semibold text-erro-tinta'

const COLUNAS = ['Nome', 'E-mail', 'Tipo', 'Bandas', 'Cadastro', 'Último acesso', 'E-mail confirmado', 'Suspensa']

export function Usuarios() {
  const [pedido, setPedido] = useState<Pedido>()
  const [baixando, setBaixando] = useState(false)
  const acoes = (c: Conta): AcaoDoItem[] => [
    ...(c.confirmada ? [] : [['Reenviar confirmação', MailCheck, () => setPedido(reenvia(c))] satisfies AcaoDoItem]),
    ...(c.suspensa ? [] : [['Encerrar sessões', LogOut, () => setPedido(encerra(c))] satisfies AcaoDoItem]),
    ...(c.admin ? [] : [[c.suspensa ? 'Reativar' : 'Suspender', Ban, () => setPedido(suspende(c))] satisfies AcaoDoItem]),
  ]
  const baixa = async () => {
    setBaixando(true)
    await tenta(
      api<Conta[]>('POST', '/usuarios/planilha').then((contas) =>
        baixaCsv('usuarios-music-makers.csv', COLUNAS, contas.map((c) => [
          c.nome, c.email, c.tipo === 'GESTOR' ? 'Gestor' : 'Músico', c.bandas.join(', '), data(c.cadastro), c.ultimoAcesso ? data(c.ultimoAcesso) : '', c.confirmada ? 'Sim' : 'Não', c.suspensa ? 'Sim' : 'Não',
        ]), 'pt-BR'),
      ),
    )
    void memoria.invalidateQueries({ queryKey: ['/registros'] })
    setBaixando(false)
  }
  return (
    <>
      <Lista<Conta> titulo="Usuários" descricao="Todas as contas do app. Serve para ajudar alguém que não consegue entrar ou parar quem está atrapalhando." caminho="/usuarios" buscar="Buscar por nome ou e-mail"
        mostrar={[['TODAS', 'Todas'], ['NOVAS7', 'Novas, 7 dias'], ['NOVAS30', 'Novas, 30 dias'], ['PARADAS', 'Paradas', 'há 30 dias'], ['SEM_CONFIRMAR', 'Sem confirmar', 'o e-mail'], ['SEM_BANDA', 'Sem banda'], ['SUSPENSAS', 'Suspensas'], ['GESTORES', 'Gestores'], ['MUSICOS', 'Músicos']]}
        ordens={[['ACESSO', 'Último acesso'], ['CADASTRO', 'Mais novas'], ['NOME', 'Nome']]}
        acoes={<button className={`${estiloContorno} disabled:opacity-60`} disabled={baixando} onClick={() => void baixa()}><Download size={18} /> Baixar planilha</button>}
        ajuda={<OQueFaz itens={[['Reenviar confirmação', 'manda outro e-mail com o link, para quem nunca confirmou a conta.'], ['Encerrar sessões', 'a pessoa sai em todos os aparelhos e precisa entrar de novo. Use se alguém perdeu o celular.'], ['Suspender', 'a pessoa sai do app na hora e não entra até você reativar. Nada é apagado.'], ['Baixar planilha', 'nome, e-mail e datas de todas as contas. São dados pessoais: guarde com cuidado. Fica no Registro quem baixou.']]} />}>
        {(c) => (
          <>
            <div className="min-w-0 max-md:pr-10">
              <p className="break-words"><b>{c.nome}</b> <span className="text-suave">· {c.tipo === 'GESTOR' ? 'Gestor' : 'Músico'}</span></p>
              <p className="text-[15px] break-all text-suave">{c.email}</p>
              {c.bandas.length > 0 && <p className="mt-1 text-[15px] break-words">{c.bandas.join(', ')}</p>}
              {!c.confirmada && <p className={selo}>E-mail sem confirmar</p>}
              {c.suspensa && <p className={selo}>Suspensa</p>}
              <div className="mt-3 flex flex-wrap gap-2 max-md:hidden">
                {acoes(c).map(([nome, , faz]) => <button key={nome} className={botao} onClick={faz}>{nome}</button>)}
              </div>
              <Menu className="absolute top-2 -right-2 md:hidden" alvo={c.nome} itens={acoes(c)} />
            </div>
            <Datas>
              <p>{c.ultimoAcesso ? <>Último acesso em <b className="text-tinta">{data(c.ultimoAcesso)}</b></> : 'Nenhum acesso contado'}</p>
              <p>Conta de {data(c.cadastro)}</p>
              <p className="mt-1 flex flex-wrap gap-x-3 md:justify-end">
                {c.celular && <span className="inline-flex items-center gap-1"><Smartphone size={16} aria-hidden="true" /> Celular</span>}
                {c.computador && <span className="inline-flex items-center gap-1"><Monitor size={16} aria-hidden="true" /> Computador</span>}
                {c.instalado && <span>App instalado</span>}
              </p>
            </Datas>
          </>
        )}
      </Lista>
      {pedido && <Acao {...pedido} aoFechar={() => setPedido(undefined)} />}
    </>
  )
}

const reenvia = (c: Conta): Pedido => ({
  titulo: 'Reenviar confirmação?', texto: `${c.nome} recebe outro e-mail com o link, em ${c.email}.`, botao: 'Reenviar', metodo: 'POST', caminho: `/usuarios/${c.id}/confirmacao`,
})
const encerra = (c: Conta): Pedido => ({
  titulo: 'Encerrar sessões?', texto: `${c.nome} sai do app em todos os aparelhos e precisa entrar de novo.`, botao: 'Encerrar', metodo: 'DELETE', caminho: `/usuarios/${c.id}/sessoes`,
})
export function Publicos() {
  const [pedido, setPedido] = useState<Pedido>()
  return (
    <>
      <Lista<Publico> titulo="Público" descricao="Páginas e vagas que qualquer pessoa vê na internet, e o que você tirou do ar. Serve para conferir se há algo impróprio." caminho="/publicos" buscar="Buscar por nome ou cidade"
        mostrar={[['TODOS', 'Tudo'], ['MUSICOS', 'Músicos'], ['BANDAS', 'Bandas'], ['VAGAS', 'Vagas'], ['BLOQUEADOS', 'Fora do ar']]}
        ajuda={<OQueFaz itens={[['Tirar do ar', 'some para todo mundo, e quem cuida recebe um aviso. Ele não consegue ligar de novo.'], ['Liberar', 'devolve a escolha para quem cuida. Não volta sozinho: ele precisa ligar.']]} />}>
        {(p) => (
          <>
            <div className="min-w-0">
              <p className="break-words"><b>{p.nome}</b> <span className="text-suave">· {[TIPOS[p.tipo], p.detalhe].filter(Boolean).join(' · ')}</span></p>
              {p.bloqueada && <p className={selo}>Fora do ar</p>}
            </div>
            <div className="flex shrink-0 flex-wrap items-start gap-2 max-md:mt-3">
              {!p.bloqueada && <a className={botao} href={p.caminho} target="_blank" rel="noreferrer">Abrir <ExternalLink size={16} aria-hidden="true" /></a>}
              <button className={botao} onClick={() => setPedido(bloqueia(p))}>{p.bloqueada ? 'Liberar' : 'Tirar do ar'}</button>
            </div>
          </>
        )}
      </Lista>
      {pedido && <Acao {...pedido} aoFechar={() => setPedido(undefined)} />}
    </>
  )
}

export function Bandas() {
  return (
    <Lista<Banda> titulo="Bandas" descricao="Quem está usando e quanto cada banda já cadastrou. Só aparecem quantidades, porque o conteúdo é da banda." caminho="/bandas" buscar="Buscar por nome ou cidade"
      mostrar={[['TODAS', 'Todas'], ['NOVAS30', 'Novas, 30 dias'], ['PARADAS', 'Paradas', 'há 30 dias'], ['SO_UMA_PESSOA', 'Uma pessoa']]}
      ordens={[['MUDANCA', 'Mais ativas'], ['CRIACAO', 'Mais novas'], ['INTEGRANTES', 'Maiores'], ['NOME', 'Nome']]}>
      {(b) => (
        <>
          <div className="min-w-0">
            <p className="break-words"><b>{b.nome}</b> {b.cidade && <span className="text-suave">· {[b.cidade, b.estado].filter(Boolean).join(', ')}</span>}</p>
            <p className="mt-1 text-[15px]">
              {[
                conta(b.integrantes, 'integrante', 'integrantes'),
                conta(b.eventos, 'evento', 'eventos'),
                conta(b.musicas, 'música', 'músicas'),
                conta(b.lancamentos, 'lançamento', 'lançamentos'),
                conta(b.vagas, 'vaga', 'vagas'),
              ].join(' · ')}
            </p>
          </div>
          <Datas>
            <p>{b.ultimaMudanca ? <>Última mudança em <b className="text-tinta">{dataDe(b.ultimaMudanca)}</b></> : 'Sem mudança recente'}</p>
            {b.criadaEm && <p>Criada em {dataDe(b.criadaEm)}</p>}
          </Datas>
        </>
      )}
    </Lista>
  )
}
