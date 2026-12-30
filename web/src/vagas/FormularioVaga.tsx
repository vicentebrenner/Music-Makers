import { agora, diaDe } from '../agenda/datas'
import { api, type Banda, type Vaga } from '../api/cliente'
import { memoria } from '../api/useBusca'
import { CampoData } from '../componentes/DataHora'
import { inteiro } from '../componentes/mascaras'
import { CidadeEstado } from '../componentes/CidadeEstado'
import { Campo, Formulario, Texto } from '../componentes/Formulario'
import { Opcoes } from '../componentes/Opcoes'
import { Janela } from '../componentes/Janela'
import { instrumentosComIcone } from '../perfil/icones'
import { emItens, niveis } from '../perfil/listas'
import { usePreferencias } from '../preferencias/contexto'

type Props = { banda: Pick<Banda, 'id' | 'cidade' | 'estado'>; vaga?: Vaga; aoFechar: () => void; aoSalvar?: () => void }

const QUALQUER = 'QUALQUER'

export function FormularioVaga({ banda, vaga, aoFechar, aoSalvar }: Props) {
  const { t, idioma } = usePreferencias()
  return (
    <Janela larga titulo={vaga ? t.vagas.editar : t.vagas.publicar} aoFechar={aoFechar}>
      <Formulario
        duas
        botao={vaga ? t.agenda.salvar : t.vagas.publicar}
        enviar={async ({ nivel, dataLimite, pagamento, quantidade, ...dados }) => {
          const corpo = { ...dados, nivel: nivel === QUALQUER ? null : nivel, dataLimite: dataLimite || null, pagamento: pagamento === QUALQUER ? null : pagamento, quantidade: Number(quantidade) }
          await (vaga ? api('PUT', `/vagas/${vaga.id}`, corpo) : api('POST', `/vagas/banda/${banda.id}`, corpo))
          void memoria.invalidateQueries()
          aoFechar()
          aoSalvar?.()
        }}
      >
        {vaga && (
          <Opcoes rotulo={t.repertorio.situacao} name="status" inicial={vaga.status} itens={Object.entries(t.vagas.status).map(([valor, nome]) => ({ valor, nome }))} />
        )}
        <Campo rotulo={t.vagas.nome} dica={t.vagas.dicaNome} name="titulo" maxLength={255} defaultValue={vaga?.titulo} />
        <div className="grid grid-cols-2 gap-3">
          <Opcoes rotulo={t.vagas.instrumento} name="instrumento" inicial={vaga?.instrumento} itens={instrumentosComIcone(idioma)} />
          <Opcoes rotulo={t.perfil.nivel} name="nivel" inicial={vaga?.nivel ?? QUALQUER} itens={[{ valor: QUALQUER, nome: t.vagas.qualquer }, ...emItens(niveis, idioma)]} />
        </div>
        <CidadeEstado cidade={vaga ? vaga.cidade : banda.cidade} estado={vaga ? vaga.estado : banda.estado} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Opcoes rotulo={t.vagas.pagamento} name="pagamento" inicial={vaga?.pagamento ?? QUALQUER} itens={[{ valor: QUALQUER, nome: t.vagas.semDizer }, ...Object.entries(t.vagas.pagamentos).map(([valor, nome]) => ({ valor, nome }))]} />
          <Campo rotulo={t.vagas.ensaiosOpcional} placeholder={t.vagas.dicaEnsaios} name="ensaios" required={false} maxLength={100} defaultValue={vaga?.ensaios ?? ''} />
        </div>
        <Texto rotulo={t.vagas.descricao} placeholder={t.vagas.dicaDescricao} name="descricao" rows={4} maxLength={3000} defaultValue={vaga?.descricao ?? ''} />
        <div className="grid grid-cols-2 items-end gap-3">
          <Campo rotulo={t.vagas.quantas} name="quantidade" inputMode="numeric" mascara={inteiro(50)} pattern="[1-9]\d?" defaultValue={vaga?.quantidade ?? 1} />
          <CampoData opcional rotulo={t.vagas.ate} name="dataLimite" min={diaDe(agora())} inicial={vaga?.dataLimite} />
        </div>
      </Formulario>
    </Janela>
  )
}
