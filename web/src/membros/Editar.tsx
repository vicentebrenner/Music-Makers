import { Crown } from 'lucide-react'
import { useState } from 'react'
import { agora, diaDe } from '../agenda/datas'
import { api, ErroApi, type Integrante, type Modulo } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { useBanda } from '../banda/contexto'
import { Confirma } from '../componentes/Confirma'
import { CampoData } from '../componentes/DataHora'
import { Escolha } from '../componentes/Escolha'
import { estiloLeve } from '../componentes/estilos'
import { Campo, Formulario, Marca } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { Liga } from '../componentes/Liga'
import { useSessao } from '../conta/contexto'
import { usePreferencias } from '../preferencias/contexto'

export function Editar({ membro, aoFechar }: { membro: Integrante; aoFechar: () => void }) {
  const { t } = usePreferencias()
  const { atualiza } = useSessao()
  const { banda } = useBanda()
  const [gestor, setGestor] = useState(membro.gestor)
  const [prazo, setPrazo] = useState<'sempre' | 'data'>(membro.gestorAte ? 'data' : 'sempre')
  const [ate, setAte] = useState(membro.gestorAte ?? '')
  const [passando, setPassando] = useState(false)
  const modulos = Object.entries(t.membros.modulos) as [Modulo, string][]
  const souDono = banda!.dono
  // Gestor pode dar o cargo; tirar ou mudar o prazo de quem já tem é só do dono. Cada um pode deixar o próprio
  const mudaCargo = !membro.dono && (souDono || !membro.gestor || membro.eu)

  return (
    <Janela titulo={membro.nome} aoFechar={aoFechar}>
      <Formulario
        botao={t.agenda.salvar}
        enviar={async (dados) => {
          if (gestor && prazo === 'data' && !ate) throw new ErroApi(0, t.membros.escolhaDia)
          const permissoes = Object.fromEntries(modulos.map(([modulo]) => [modulo, gestor ? membro.permissoes![modulo] : modulo in dados]))
          await api('PUT', `/bandas/membros/${membro.id}`, { funcao: dados.funcao, gestor, gestorAte: gestor && prazo === 'data' ? ate : null, permissoes })
          void memoria.invalidateQueries()
          if (membro.eu) void atualiza()
          aoFechar()
        }}
      >
        <Campo rotulo={t.membros.funcao} dica={t.membros.dicaFuncao} name="funcao" required={false} maxLength={100} defaultValue={membro.funcao ?? ''} />
        {mudaCargo && (
          <div className="rounded-3xl bg-aba px-4 py-2">
            <Liga rotulo={t.membros.ehGestor} ligado={gestor} aoMudar={setGestor} />
            <p className="mb-2 text-[15px] text-wrap text-suave">{t.membros.gestorTexto}</p>
            {gestor && (souDono || !membro.gestor) && (
              <div className="grid gap-3 pt-2 pb-3 [&_button]:!bg-fundo [&_button[aria-pressed=true]]:!bg-botao">
                <Escolha rotulo={t.membros.porQuanto} atual={prazo} opcoes={[['sempre', t.membros.sempre], ['data', t.membros.ateData]]} aoEscolher={setPrazo} className="bg-fundo" />
                {prazo === 'data' && <CampoData rotulo={t.membros.ultimoDia} inicial={ate} min={diaDe(agora())} aoMudar={setAte} />}
              </div>
            )}
          </div>
        )}
        {!gestor && (
          <fieldset>
            <legend className="mb-1 font-semibold">{t.membros.podeMexer}</legend>
            {modulos.map(([modulo, nome]) => <Marca key={modulo} rotulo={nome} name={modulo} defaultChecked={membro.permissoes?.[modulo]} />)}
          </fieldset>
        )}
      </Formulario>
      {souDono && !membro.eu && <button className={`${estiloLeve} mt-3 min-h-12 w-full bg-aba`} onClick={() => setPassando(true)}><Crown size={18} /> {t.membros.passar}</button>}
      {passando && (
        <Confirma
          titulo={t.membros.passarTitulo}
          texto={`${membro.nome} ${t.membros.passarTexto}`}
          botao={t.membros.passar}
          enviar={async () => {
            await api('PUT', `/bandas/${banda!.banda.id}/dono/${membro.id}`)
            await memoria.invalidateQueries()
          }}
          aoFechar={() => {
            setPassando(false)
            aoFechar()
          }}
        />
      )}
    </Janela>
  )
}
