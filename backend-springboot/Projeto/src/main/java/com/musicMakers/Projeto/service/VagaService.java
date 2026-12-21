package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CandidatoCompativelDTO;
import com.musicMakers.Projeto.domain.dto.VagaRequestDTO;
import com.musicMakers.Projeto.domain.entity.Candidatura;
import com.musicMakers.Projeto.domain.entity.Vaga;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.BandaRepository;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.VagaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VagaService {

    private final VagaRepository vagaRepository;
    private final BandaRepository bandaRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final CandidaturaRepository candidaturaRepository;
    private final AutorizacaoService autorizacao;

    public List<Vaga> listarAbertas() {
        return vagaRepository.listarAbertas(LocalDate.now());
    }

    public List<Vaga> listarPorBanda(Long bandaId) {
        autorizacao.exigirMembro(bandaId);
        return vagaRepository.listarPorBanda(bandaId);
    }

    public Vaga buscar(Long id) {
        Vaga vaga = carregar(id);
        if (!vaga.aceitaCandidaturas()) autorizacao.exigirMembro(vaga.getBandaId());
        return vaga;
    }

    @Transactional
    public Vaga criar(Long bandaId, VagaRequestDTO dados) {
        autorizacao.exigirGestor(bandaId);
        if (dados.getInstrumentoNecessario() == null) dados.setInstrumentoNecessario(dados.getFuncao());
        if (dados.getTitulo() == null || dados.getInstrumentoNecessario() == null) {
            throw ApiException.invalido("Informe o título e a função da vaga.");
        }
        Vaga vaga = new Vaga();
        vaga.setBanda(bandaRepository.findById(bandaId).orElseThrow());
        vaga.setStatus("ABERTA");
        copiar(dados, vaga);
        return vagaRepository.save(vaga);
    }

    @Transactional
    public Vaga atualizar(Long id, VagaRequestDTO dados) {
        Vaga vaga = carregarComoGestor(id);
        if (dados.getInstrumentoNecessario() == null) dados.setInstrumentoNecessario(dados.getFuncao());
        copiar(dados, vaga);
        return vaga;
    }

    @Transactional
    public void excluir(Long id) {
        vagaRepository.delete(carregarComoGestor(id));
    }

    @Transactional(readOnly = true)
    public List<CandidatoCompativelDTO> buscarCompativeis(Long id) {
        Vaga vaga = carregarComoGestor(id);
        Map<Long, String> candidaturas = candidaturaRepository.findByVagaIdOrderById(id).stream()
                .collect(Collectors.toMap(c -> c.getPerfilMusico().getId(), Candidatura::getStatus));
        return perfilRepository.listarParaCompatibilidade().stream()
                .filter(perfil -> Compatibilidade.tocaInstrumento(vaga, perfil))
                .map(perfil -> new CandidatoCompativelDTO(perfil, Compatibilidade.percentual(vaga, perfil),
                        candidaturas.getOrDefault(perfil.id(), "NAO_CANDIDATADO"), perfil.nome()))
                .sorted(Comparator.comparingInt(CandidatoCompativelDTO::percentualCompatibilidade).reversed())
                .limit(50)
                .toList();
    }

    private void copiar(VagaRequestDTO dados, Vaga vaga) {
        Campos.seInformado(dados.getTitulo(), vaga::setTitulo);
        Campos.seInformado(dados.getDescricao(), vaga::setDescricao);
        Campos.seInformado(dados.getQuantidadeVagas(), vaga::setQuantidadeVagas);
        Campos.seInformado(dados.getResponsabilidades(), vaga::setResponsabilidades);
        Campos.seInformado(dados.getRequisitosObrigatorios(), vaga::setRequisitosObrigatorios);
        Campos.seInformado(dados.getRequisitosDesejaveis(), vaga::setRequisitosDesejaveis);
        Campos.seInformado(dados.getNivelExperiencia(), vaga::setNivelExperiencia);
        Campos.seInformado(dados.getDataLimite(), vaga::setDataLimite);
        Campos.seInformado(dados.getPais(), vaga::setPais);
        Campos.seInformado(dados.getEstado(), vaga::setEstado);
        Campos.seInformado(dados.getRegiao(), vaga::setRegiao);
        Campos.seInformado(dados.getCidade(), vaga::setCidade);
        Campos.seInformado(dados.getBairro(), vaga::setBairro);
        Campos.seInformado(dados.getFuncao(), vaga::setFuncao);
        Campos.seInformado(dados.getInstrumentoNecessario(), vaga::setInstrumentoNecessario);
        Campos.seInformado(dados.getStatus(), vaga::setStatus);
    }

    private Vaga carregarComoGestor(Long id) {
        Vaga vaga = carregar(id);
        autorizacao.exigirGestor(vaga.getBandaId());
        return vaga;
    }

    private Vaga carregar(Long id) {
        return vagaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Vaga não encontrada."));
    }
}
