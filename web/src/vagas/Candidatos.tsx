import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { api, ErroApi, type Candidatura, type Combina as DadosCombina, type PerfilPublico, type Vaga } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { Confirma } from '../componentes/Confirma'
import { estiloBotao, estiloLeve } from '../componentes/estilos'
import { Inicial } from '../componentes/Inicial'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Bloquear } from '../publico/Bloquear'
import { Contato } from '../publico/Contato'
import { estiloDiscreto } from '../publico/Denunciar'
import { Videos } from '../publico/Videos'
import { Combina } from './Combina'

type Compativel = { usuarioId: number; perfil: PerfilPublico; combina: DadosCombina; convidado: boolean }

export function Candidatos({ vaga }: { vaga: Vaga }) {
  const { t } = usePreferencias()
  const { dados: candidatos } = useBusca<Candidatura[]>(`/candidaturas/vaga/${vaga.id}`)
  const { dados: compativeis } = useBusca<Compativel[]>(vaga.aberta ? `/vagas/${vaga.id}/compativeis` : null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const [avaliando, setAvaliando] = useState<{ candidato: Candidatura; aprova: boolean }>()

  const convida = async (usuarioConvidadoId: number) => {
    setErro('')
    setOcupado(true)
    try {
      await api('POST', '/convites', { bandaId: vaga.banda.id, usuarioConvidadoId })
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    }
    await memoria.invalidateQueries()
    setOcupado(false)
  }

  return (
    <>
      <h2 className="mt-12 mb-5 text-3xl">{t.vagas.candidatos}{Boolean(candidatos?.length) && <span className="text-suave"> {candidatos!.length}</span>}</h2>
      <Erro texto={erro} />
      {candidatos?.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.vagas.semCandidatos}</p>}
      <ul className="grid grid-cols-1 gap-3">
        {candidatos?.map((c) => (
          <Musico key={c.id} perfil={c.perfil!} combina={c.combina!}>
            {c.mensagem && <blockquote className="mt-4 rounded-3xl bg-fundo p-4 break-words whitespace-pre-line">{c.mensagem}</blockquote>}
            {c.perfil!.biografia && <p className="mt-4 max-w-[65ch] text-wrap break-words whitespace-pre-line">{c.perfil!.biografia}</p>}
            {c.perfil!.videos.length > 0 && <div className="mt-4"><Videos links={c.perfil!.videos} /></div>}
            <Contato {...c.perfil!} />
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {c.status === 'PENDENTE' ? (
                <>
                  <button className={`${estiloBotao} disabled:opacity-60`} disabled={ocupado} onClick={() => setAvaliando({ candidato: c, aprova: true })}>{t.vagas.aprovar}</button>
                  <button className={`${estiloLeve} min-h-12 bg-fundo`} disabled={ocupado} onClick={() => setAvaliando({ candidato: c, aprova: false })}>{t.vagas.recusar}</button>
                </>
              ) : (
                <b>{t.vagas.avaliacoes[c.status]}</b>
              )}
              <Bloquear origem="CANDIDATURA" alvo={c.id} nome={c.perfil!.nome} className={estiloDiscreto} />
            </div>
          </Musico>
        ))}
      </ul>
      {avaliando && (
        <Confirma
          perigo={!avaliando.aprova}
          titulo={avaliando.aprova ? t.vagas.aprovarTitulo : t.vagas.recusarTitulo}
          texto={`${avaliando.candidato.perfil!.nome} ${avaliando.aprova ? t.vagas.aprovarTexto : t.vagas.recusarTexto}`}
          botao={avaliando.aprova ? t.vagas.aprovar : t.vagas.recusar}
          aoFechar={() => setAvaliando(undefined)}
          enviar={async () => {
            await api('PUT', `/candidaturas/${avaliando.candidato.id}/${avaliando.aprova ? 'aprovar' : 'rejeitar'}`)
            await memoria.invalidateQueries()
          }}
        />
      )}
      {compativeis && (
        <>
          <h2 className="mt-12 mb-2 text-3xl">{t.vagas.quemCombina}</h2>
          <p className="mb-5 text-suave">{t.vagas.quemCombinaTexto}</p>
          {compativeis.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.vagas.ninguem}</p>}
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {compativeis.map(({ usuarioId, perfil, combina, convidado }) => (
              <Musico key={usuarioId} perfil={perfil} combina={combina}>
                <div className="mt-auto pt-4">
                  {convidado ? (
                    <b className="block min-h-11 content-center">{t.membros.convidado}</b>
                  ) : (
                    <button className={`${estiloLeve} bg-fundo`} disabled={ocupado} onClick={() => convida(usuarioId)}>
                      {t.vagas.chamar}
                    </button>
                  )}
                </div>
              </Musico>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

function Musico({ perfil, combina, children }: { perfil: PerfilPublico; combina: DadosCombina; children: ReactNode }) {
  const { idioma } = usePreferencias()
  return (
    <li className="surge flex flex-col rounded-[28px] bg-aba p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <Inicial nome={perfil.nome} foto={perfil.foto} />
        <div className="min-w-0 flex-1">
          <h3 className="text-2xl leading-tight font-[850] tracking-tight break-words">
            {perfil.username ? <Link className="underline" to={`/m/${perfil.username}`}>{perfil.nome}</Link> : perfil.nome}
          </h3>
          <p className="mt-1 text-wrap text-suave">
            {[perfil.instrumentos.map((i) => noIdioma(i, instrumentos, idioma)).join(', '), perfil.nivel && noIdioma(perfil.nivel, niveis, idioma), lugar(perfil)].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
      <Combina dados={combina} />
      {children}
    </li>
  )
}
