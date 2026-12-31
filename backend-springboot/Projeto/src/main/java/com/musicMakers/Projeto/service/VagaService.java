package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Historico.Tipo;
import com.musicMakers.Projeto.domain.dto.*;
import com.musicMakers.Projeto.domain.entity.*;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.*;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VagaService {

    private static final int POR_PAGINA = 20;
    // Ordenar pela combinação exige ver todas; além disso, só as mais novas entram
    private static final int NA_BUSCA = 300;
    private static final int COMPATIVEIS = 30;

    private final VagaRepository vagaRepository;
    private final BandaRepository bandaRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final CandidaturaRepository candidaturaRepository;
    private final ConviteBandaRepository conviteRepository;
    private final MembroBandaRepository membroRepository;
    private final AutorizacaoService autorizacao;
    private final HistoricoService historico;
    private final AvisoService avisos;
    private final BloqueioRepository bloqueioRepository;

    @Transactional(readOnly = true)
    public VagasResponse procurar(String instrumento, String nivel, String cidade, String estado, String estilo, String pagamento, int pagina) {
        Long eu = autorizacao.usuarioAtual().getId();
        var achadas = paraOMusico(vagaRepository.procurar(LocalDate.now(), exato(instrumento), exato(nivel), contem(cidade), exato(estado), contem(estilo), exato(pagamento), eu, Limit.of(NA_BUSCA)), eu);
        // As que mais combinam primeiro; no empate, as mais novas
        var ordem = achadas.stream().sorted(Comparator.comparingInt((VagaResponse v) -> v.combina() == null ? 0 : v.combina().percentual()).reversed()).toList();
        int de = Math.min(Math.clamp(pagina, 0, 1000) * POR_PAGINA, ordem.size()), ate = Math.min(de + POR_PAGINA, ordem.size());
        return new VagasResponse(ordem.subList(de, ate), ate < ordem.size(), ordem.size());
    }

    @Transactional(readOnly = true)
    public List<VagaResponse> listarPorBanda(Long bandaId) {
        autorizacao.exigirGestor(bandaId);
        Map<Long, List<VagaResponse.Candidato>> esperando = candidaturaRepository.esperandoNaBanda(bandaId).stream().collect(Collectors.groupingBy(c -> c.getVaga().getId(),
                Collectors.mapping(c -> new VagaResponse.Candidato(c.getPerfilMusico().getUsuario().getNome(), c.getPerfilMusico().getUsuario().getFoto()), Collectors.toList())));
        return vagaRepository.listarPorBanda(bandaId).stream()
                .map(v -> VagaResponse.de(v, null, null, null).com(esperando.getOrDefault(v.getId(), List.of()))).toList();
    }

    // Vaga aberta é pública. Fechada, só o gestor e quem se candidatou veem.
    @Transactional(readOnly = true)
    public VagaResponse buscar(Long id) {
        Vaga vaga = carregar(id);
        Long eu = autorizacao.usuarioOpcional().map(Usuario::getId).orElse(null);
        if (eu != null && membroRepository.findByBandaIdAndUsuarioId(vaga.getBanda().getId(), eu).filter(autorizacao::ehGestor).isPresent()) {
            return VagaResponse.de(vaga, null, null, candidaturaRepository.pendentesDaVaga(id));
        }
        if (vaga.getBanda().getTesteDe() != null) throw naoEncontrada();
        if (eu != null && bloqueioRepository.existsByUsuarioIdAndBandaId(eu, vaga.getBanda().getId())) throw naoEncontrada();
        VagaResponse resposta = eu == null ? VagaResponse.de(vaga, null, null, null) : paraOMusico(List.of(vaga), eu).getFirst();
        if (!resposta.aberta() && resposta.candidatura() == null) throw naoEncontrada();
        return resposta;
    }

    @Transactional
    public VagaResponse criar(Long bandaId, VagaRequest dados) {
        autorizacao.exigirGestor(bandaId);
        Vaga vaga = new Vaga();
        vaga.setBanda(bandaRepository.findById(bandaId).orElseThrow());
        vaga.setStatus("ABERTA");
        preencher(vaga, dados);
        vagaRepository.save(vaga);
        historico.registrar(Tipo.VAGA_CRIADA, vaga.getBanda(), vaga.getTitulo(), Map.of(), campos(vaga));
        if (vaga.aceitaCandidaturas() && vaga.getBanda().getTesteDe() == null) avisos.vagaNova(vaga);
        return VagaResponse.de(vaga, null, null, 0L);
    }

    @Transactional
    public void atualizar(Long id, VagaRequest dados) {
        Vaga vaga = carregarComoGestor(id);
        var antes = campos(vaga);
        preencher(vaga, dados);
        historico.registrar(Tipo.VAGA_MUDADA, vaga.getBanda(), vaga.getTitulo(), antes, campos(vaga));
    }

    @Transactional
    public void excluir(Long id) {
        Vaga vaga = carregarComoGestor(id);
        historico.registrar(Tipo.VAGA_EXCLUIDA, vaga.getBanda(), vaga.getTitulo(), campos(vaga), Map.of());
        avisos.vagaExcluida(vaga);
        vagaRepository.delete(vaga);
    }

    private static Map<String, String> campos(Vaga v) {
        return HistoricoService.campos("nome", v.getTitulo(), "situacaoVaga", v.getStatus(), "instrumento", v.getInstrumento(), "nivel", v.getNivel(),
                "quantidade", v.getQuantidade(), "cidade", v.getCidade(), "estado", v.getEstado(), "prazo", v.getDataLimite(), "pagamento", v.getPagamento(), "ensaios", v.getEnsaios(), "descricao", v.getDescricao());
    }

    @Transactional(readOnly = true)
    public List<MusicoCompativelResponse> buscarCompativeis(Long id) {
        Vaga vaga = carregarComoGestor(id);
        var convidados = conviteRepository.convidados(vaga.getBanda().getId());
        return compativeis(id).stream()
                .map(p -> new MusicoCompativelResponse(p.getUsuario().getId(), PerfilPublicoResponse.resumo(p), Compatibilidade.comparar(vaga, p),
                        convidados.contains(p.getUsuario().getId())))
                .sorted(Comparator.comparingInt((MusicoCompativelResponse m) -> m.combina().percentual()).reversed())
                .toList();
    }

    List<PerfilMusico> compativeis(Long id) {
        return perfilRepository.compativeis(id, autorizacao.usuarioAtual().getId(), Limit.of(COMPATIVEIS));
    }

    private List<VagaResponse> paraOMusico(List<Vaga> vagas, Long usuarioId) {
        PerfilMusico perfil = perfilRepository.findByUsuarioId(usuarioId);
        Map<Long, Candidatura> minhas = candidaturaRepository.findByPerfilMusico_UsuarioIdAndVagaIdIn(usuarioId, vagas.stream().map(Vaga::getId).toList())
                .stream().collect(Collectors.toMap(c -> c.getVaga().getId(), Function.identity()));
        return vagas.stream().map(v -> {
            Candidatura minha = minhas.get(v.getId());
            return VagaResponse.de(v, perfil == null ? null : Compatibilidade.comparar(v, perfil),
                    minha == null ? null : new VagaResponse.MinhaCandidatura(minha.getId(), minha.getStatus()), null);
        }).toList();
    }

    private void preencher(Vaga vaga, VagaRequest dados) {
        vaga.setTitulo(dados.titulo().trim());
        vaga.setInstrumento(dados.instrumento().trim());
        vaga.setDescricao(Campos.limpar(dados.descricao()));
        vaga.setNivel(Campos.limpar(dados.nivel()));
        vaga.setCidade(Campos.limpar(dados.cidade()));
        vaga.setEstado(Campos.limpar(dados.estado()));
        vaga.setQuantidade(dados.quantidade() == null ? 1 : dados.quantidade());
        vaga.setPagamento(Campos.limpar(dados.pagamento()));
        vaga.setEnsaios(Campos.limpar(dados.ensaios()));
        vaga.setDataLimite(Campos.data(dados.dataLimite()));
        Campos.seInformado(dados.status(), vaga::setStatus);
        if (vaga.isBloqueada() && "ABERTA".equals(vaga.getStatus())) throw ApiException.acessoNegado("Este conteúdo foi retirado do ar pela equipe do app. Dúvidas? Escreva para contato@vicentebrenner.com.");
    }

    private static String exato(String texto) {
        return texto == null || texto.isBlank() ? "%" : texto;
    }

    private static String contem(String texto) {
        return texto == null ? "%" : "%" + Campos.semAcento(texto.trim()) + "%";
    }

    private Vaga carregarComoGestor(Long id) {
        Vaga vaga = carregar(id);
        autorizacao.exigirGestor(vaga.getBanda().getId());
        return vaga;
    }

    private Vaga carregar(Long id) {
        return vagaRepository.findById(id).orElseThrow(VagaService::naoEncontrada);
    }

    private static ApiException naoEncontrada() {
        return ApiException.naoEncontrado("Vaga não encontrada.");
    }
}
