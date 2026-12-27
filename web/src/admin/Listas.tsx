import { ExternalLink, Monitor, Smartphone } from 'lucide-react'
import { useState } from 'react'
import { agora, diaDe } from '../agenda/datas'
import { estiloLeve } from '../componentes/estilos'
import { Acao, type Pedido } from './Acao'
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

const selo = 'mt-2 mr-2 inline-block rounded-full bg-erro px-3 py-0.5 text-[15px] font-semibold text-erro-tinta'
const botao = `${estiloLeve} bg-fundo !min-h-10 !px-4 text-[15px]`

export function Usuarios() {
  const [pedido, setPedido] = useState<Pedido>()
  return (
    <>
      <Lista<Conta> titulo="Usuários" descricao="Quem abriu o app por último aparece primeiro." caminho="/usuarios" buscar="Buscar por nome ou e-mail">
        {(c) => (
          <>
            <div className="min-w-0">
              <p className="break-words"><b>{c.nome}</b> <span className="text-suave">· {c.tipo === 'GESTOR' ? 'Gestor' : 'Músico'}</span></p>
              <p className="text-[15px] break-all text-suave">{c.email}</p>
              {c.bandas.length > 0 && <p className="mt-1 text-[15px] break-words">{c.bandas.join(', ')}</p>}
              {!c.confirmada && <p className={selo}>E-mail sem confirmar</p>}
              {c.suspensa && <p className={selo}>Suspensa</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {!c.confirmada && <button className={botao} onClick={() => setPedido(reenvia(c))}>Reenviar confirmação</button>}
                {!c.suspensa && <button className={botao} onClick={() => setPedido(encerra(c))}>Encerrar sessões</button>}
                {!c.admin && <button className={botao} onClick={() => setPedido(suspende(c))}>{c.suspensa ? 'Reativar' : 'Suspender'}</button>}
              </div>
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
const suspende = (c: Conta): Pedido =>
  c.suspensa
    ? { titulo: 'Reativar conta?', texto: `${c.nome} volta a entrar no app.`, botao: 'Reativar', metodo: 'DELETE', caminho: `/usuarios/${c.id}/suspensao` }
    : {
        titulo: 'Suspender conta?', texto: `${c.nome} sai do app na hora e não entra mais. A página pública some. Nada é apagado, e dá para reativar.`,
        botao: 'Suspender', perigo: true, metodo: 'PUT', caminho: `/usuarios/${c.id}/suspensao`,
      }

const TIPOS = { MUSICO: 'Músico', BANDA: 'Banda', VAGA: 'Vaga' }

export function Publicos() {
  const [pedido, setPedido] = useState<Pedido>()
  return (
    <>
      <Lista<Publico> titulo="Público" descricao="Páginas e vagas que qualquer pessoa vê." caminho="/publicos" buscar="Buscar por nome ou cidade">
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

const bloqueia = (p: Publico): Pedido =>
  p.bloqueada
    ? { titulo: 'Liberar?', texto: `${p.nome} não volta sozinho: quem cuida pode ligar de novo quando quiser.`, botao: 'Liberar', metodo: 'DELETE', caminho: `/publicos/${p.tipo}/${p.id}/bloqueio` }
    : {
        titulo: 'Tirar do ar?', texto: `${p.nome} some para todo mundo, e quem cuida recebe um aviso no app. Só volta depois que você liberar.`,
        botao: 'Tirar do ar', perigo: true, metodo: 'PUT', caminho: `/publicos/${p.tipo}/${p.id}/bloqueio`,
      }

export function Bandas() {
  return (
    <Lista<Banda> titulo="Bandas" descricao="Só quantidades: o conteúdo é da banda." caminho="/bandas" buscar="Buscar por nome ou cidade">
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
            <p>{b.ultimaMudanca ? <>Última mudança em <b className="text-tinta">{dataDe(b.ultimaMudanca)}</b></> : 'Nenhuma mudança em 6 meses'}</p>
            {b.criadaEm && <p>Criada em {dataDe(b.criadaEm)}</p>}
          </Datas>
        </>
      )}
    </Lista>
  )
}
