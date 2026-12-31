import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, type Integrante, type Painel } from '../api/cliente'
import { memoria, useBusca } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { reais } from '../caixa/dinheiro'
import { estiloBotao } from '../componentes/estilos'
import { Formulario } from '../componentes/Formulario'
import { Foto } from '../componentes/Foto'
import { Janela } from '../componentes/Janela'
import { useSessao } from '../conta/contexto'
import { funcaoNoIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

// O dono só sai deixando alguém no lugar. Sozinho na banda, o caminho é excluir
export function Sair({ aoFechar, aoExcluir }: { aoFechar: () => void; aoExcluir: () => void }) {
  const { t, idioma } = usePreferencias()
  const { banda, dono } = useBanda().banda!
  const { atualiza } = useSessao()
  const vai = useNavigate()
  const { dados } = useBusca<Integrante[]>(dono ? `/bandas/${banda.id}/membros` : null)
  const { dados: painel } = useBusca<Painel>(`/painel?banda=${banda.id}`)
  const aReceber = painel?.meuCache?.aReceber ?? 0
  const [novo, setNovo] = useState<number>()
  const outros = dados?.filter((m) => !m.eu) ?? []
  if (dono && !dados) return null

  return (
    <Janela titulo={t.membros.sair} aoFechar={aoFechar}>
      {dono && outros.length === 0 ? (
        <>
          <p className="mb-5 text-wrap">{t.membros.sozinho}</p>
          <button className={`${estiloBotao} w-full justify-center !bg-perigo !text-white`} onClick={aoExcluir}>{t.config.excluirBanda}</button>
        </>
      ) : (
        <Formulario
          perigo
          botao={t.membros.sair}
          enviar={async () => {
            await api('DELETE', `/bandas/${banda.id}/saida${novo ? `?novoDono=${novo}` : ''}`)
            await atualiza()
            void memoria.invalidateQueries()
            void vai('/painel')
          }}
        >
          {dono && (
            <fieldset>
              <legend className="mb-3 text-lg font-bold">{t.membros.quemFica}</legend>
              <div className="grid gap-1.5">
                {outros.map((m) => (
                  <label key={m.id} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl bg-aba p-2.5 transition-colors has-checked:bg-botao has-checked:text-botao-tinta has-focus-visible:outline-3 has-focus-visible:outline-[#3f8cff]">
                    <input type="radio" name="dono" required className="sr-only" checked={novo === m.id} onChange={() => setNovo(m.id)} />
                    <Foto foto={m.foto} className="size-10" />
                    <span className="min-w-0"><b className="block truncate">{m.nome}</b><span className="block truncate text-[15px] opacity-80">{m.funcao ? funcaoNoIdioma(m.funcao, idioma) : t.membros.semFuncao}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <p className="text-wrap">{banda.nome}: {t.membros.sairTexto}</p>
          {aReceber > 0 && <p className="rounded-xl bg-erro px-5 py-3 text-wrap text-erro-tinta">{t.membros.sairComCache.replace('{valor}', reais(aReceber, idioma))}</p>}
        </Formulario>
      )}
    </Janela>
  )
}
