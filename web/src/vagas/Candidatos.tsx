import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { api, ErroApi, type Candidatura, type Combina as DadosCombina, type PerfilPublico, type Vaga } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { Erro } from '../componentes/Aviso'
import { estiloBotao } from '../componentes/estilos'
import { instrumentos, lugar, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'
import { Contato } from '../publico/Contato'
import { Videos } from '../publico/Videos'
import { Combina } from './Combina'

type Compativel = { usuarioId: number; perfil: PerfilPublico; combina: DadosCombina; convidado: boolean }

export function Candidatos({ vaga }: { vaga: Vaga }) {
  const { t } = usePreferencias()
  const { dados: candidatos } = useBusca<Candidatura[]>(`/candidaturas/vaga/${vaga.id}`)
  const { dados: compativeis } = useBusca<Compativel[]>(vaga.aberta ? `/vagas/${vaga.id}/compativeis` : null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const manda = async (metodo: 'PUT' | 'POST', caminho: string, corpo?: object) => {
    setErro('')
    setOcupado(true)
    try {
      await api(metodo, caminho, corpo)
    } catch (e) {
      setErro((e instanceof ErroApi && e.message) || t.formulario.semConexao)
    }
    await memoria.invalidateQueries()
    setOcupado(false)
  }

  return (
    <>
      <h2 className="mt-12 mb-5 text-3xl">{t.vagas.candidatos}</h2>
      <Erro texto={erro} />
      {candidatos?.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.vagas.semCandidatos}</p>}
      <ul className="grid gap-3">
        {candidatos?.map((c) => (
          <Musico key={c.id} perfil={c.perfil!} combina={c.combina!}>
            {c.mensagem && <blockquote className="mt-4 rounded-3xl bg-fundo p-4 break-words whitespace-pre-line">{c.mensagem}</blockquote>}
            {c.perfil!.biografia && <p className="mt-4 max-w-[65ch] text-wrap break-words whitespace-pre-line">{c.perfil!.biografia}</p>}
            {c.perfil!.videos.length > 0 && <div className="mt-4"><Videos links={c.perfil!.videos} /></div>}
            <Contato {...c.perfil!} />
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {c.status === 'PENDENTE' ? (
                <>
                  <button className={`${estiloBotao} disabled:opacity-60`} disabled={ocupado} onClick={() => manda('PUT', `/candidaturas/${c.id}/aprovar`)}>{t.vagas.aprovar}</button>
                  <button className="min-h-11 px-3 font-bold underline" disabled={ocupado} onClick={() => manda('PUT', `/candidaturas/${c.id}/rejeitar`)}>{t.vagas.recusar}</button>
                </>
              ) : (
                <b>{t.vagas.avaliacoes[c.status]}</b>
              )}
            </div>
          </Musico>
        ))}
      </ul>
      {compativeis && (
        <>
          <h2 className="mt-12 mb-2 text-3xl">{t.vagas.quemCombina}</h2>
          <p className="mb-5 text-suave">{t.vagas.quemCombinaTexto}</p>
          {compativeis.length === 0 && <p className="rounded-[28px] bg-aba p-6 text-suave">{t.vagas.ninguem}</p>}
          <ul className="grid gap-3 lg:grid-cols-2">
            {compativeis.map(({ usuarioId, perfil, combina, convidado }) => (
              <Musico key={usuarioId} perfil={perfil} combina={combina}>
                <div className="mt-auto pt-4">
                  {convidado ? (
                    <b className="block min-h-11 content-center">{t.membros.convidado}</b>
                  ) : (
                    <button className="min-h-11 font-bold underline" disabled={ocupado} onClick={() => manda('POST', '/convites', { bandaId: vaga.banda.id, usuarioConvidadoId: usuarioId })}>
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
      <h3 className="text-2xl leading-tight font-[850] tracking-tight break-words">
        {perfil.username ? <Link className="underline" to={`/m/${perfil.username}`}>{perfil.nome}</Link> : perfil.nome}
      </h3>
      <p className="mt-1 text-wrap text-suave">
        {[perfil.instrumentos.map((i) => noIdioma(i, instrumentos, idioma)).join(', '), perfil.nivel && noIdioma(perfil.nivel, niveis, idioma), lugar(perfil)].filter(Boolean).join(' · ')}
      </p>
      <Combina dados={combina} />
      {children}
    </li>
  )
}
