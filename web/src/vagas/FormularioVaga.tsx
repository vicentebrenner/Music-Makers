import { agora, diaDe } from '../agenda/datas'
import { api, type Banda, type Vaga } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { CampoData } from '../componentes/DataHora'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { Campo, Formulario, Opcoes, Texto } from '../componentes/Formulario'
import { Janela } from '../componentes/Janela'
import { instrumentos, niveis, noIdioma } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

type Props = { banda: Pick<Banda, 'id' | 'cidade' | 'estado'>; vaga?: Vaga; aoFechar: () => void; aoSalvar?: () => void }

const QUALQUER = 'QUALQUER'

export function FormularioVaga({ banda, vaga, aoFechar, aoSalvar }: Props) {
  const { t, idioma } = usePreferencias()
  return (
    <Janela titulo={vaga ? t.vagas.editar : t.vagas.publicar} aoFechar={aoFechar}>
      <Formulario
        botao={vaga ? t.agenda.salvar : t.vagas.publicar}
        enviar={async ({ nivel, dataLimite, quantidade, ...dados }) => {
          const corpo = { ...dados, nivel: nivel === QUALQUER ? null : nivel, dataLimite: dataLimite || null, quantidade: Number(quantidade) }
          await (vaga ? api('PUT', `/vagas/${vaga.id}`, corpo) : api('POST', `/vagas/banda/${banda.id}`, corpo))
          void memoria.invalidateQueries()
          aoFechar()
          aoSalvar?.()
        }}
      >
        {vaga && (
          <Opcoes rotulo={t.repertorio.situacao} name="status" defaultValue={vaga.status}>
            {Object.entries(t.vagas.status).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
          </Opcoes>
        )}
        <Campo rotulo={t.vagas.nome} dica={t.vagas.dicaNome} name="titulo" maxLength={255} defaultValue={vaga?.titulo} />
        <div className="grid grid-cols-2 gap-3">
          <Opcoes rotulo={t.vagas.instrumento} name="instrumento" defaultValue={vaga?.instrumento ?? ''}>
            {Object.keys(instrumentos).map((i) => <option key={i} value={i}>{noIdioma(i, instrumentos, idioma)}</option>)}
          </Opcoes>
          <Opcoes rotulo={t.perfil.nivel} name="nivel" defaultValue={vaga?.nivel ?? QUALQUER}>
            <option value={QUALQUER}>{t.vagas.qualquer}</option>
            {Object.keys(niveis).map((n) => <option key={n} value={n}>{noIdioma(n, niveis, idioma)}</option>)}
          </Opcoes>
        </div>
        <CidadeEstado cidade={vaga ? vaga.cidade : banda.cidade} estado={vaga ? vaga.estado : banda.estado} />
        <Texto rotulo={t.vagas.descricao} placeholder={t.vagas.dicaDescricao} name="descricao" rows={4} maxLength={3000} defaultValue={vaga?.descricao ?? ''} />
        <div className="grid grid-cols-2 items-end gap-3">
          <Campo rotulo={t.vagas.quantas} name="quantidade" type="number" min={1} max={50} defaultValue={vaga?.quantidade ?? 1} />
          <CampoData opcional rotulo={t.vagas.ate} name="dataLimite" min={diaDe(agora())} inicial={vaga?.dataLimite} />
        </div>
      </Formulario>
    </Janela>
  )
}
