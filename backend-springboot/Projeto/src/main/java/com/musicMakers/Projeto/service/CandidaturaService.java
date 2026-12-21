package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.CandidaturaResponseDTO;
import com.musicMakers.Projeto.domain.entity.Candidatura;
import com.musicMakers.Projeto.domain.entity.PerfilMusico;
import com.musicMakers.Projeto.domain.entity.Vaga;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.CandidaturaRepository;
import com.musicMakers.Projeto.repository.PerfilMusicoRepository;
import com.musicMakers.Projeto.repository.VagaRepository;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CandidaturaService {

    private final CandidaturaRepository candidaturaRepository;
    private final VagaRepository vagaRepository;
    private final PerfilMusicoRepository perfilRepository;
    private final AutorizacaoService autorizacao;

    @Transactional
    public CandidaturaResponseDTO candidatar(Long vagaId) {
        PerfilMusico perfil = perfilRepository.findByUsuarioId(autorizacao.usuarioAtual().getId());
        if (perfil == null) throw ApiException.conflito("Complete seu perfil de músico antes de se candidatar.");
        Vaga vaga = vagaRepository.findById(vagaId).orElseThrow(() -> ApiException.naoEncontrado("Vaga não encontrada."));
        if (!vaga.aceitaCandidaturas()) throw ApiException.conflito("Esta vaga não está mais aberta para candidaturas.");
        if (candidaturaRepository.existsByVagaIdAndPerfilMusicoId(vagaId, perfil.getId())) {
            throw ApiException.conflito("Você já se candidatou a esta vaga.");
        }
        Candidatura candidatura = new Candidatura();
        candidatura.setVaga(vaga);
        candidatura.setPerfilMusico(perfil);
        candidatura.setStatus("PENDENTE");
        return CandidaturaResponseDTO.fromEntity(candidaturaRepository.save(candidatura));
    }

    public List<CandidaturaResponseDTO> listarPorVaga(Long vagaId) {
        Vaga vaga = vagaRepository.findById(vagaId).orElseThrow(() -> ApiException.naoEncontrado("Vaga não encontrada."));
        autorizacao.exigirGestor(vaga.getBandaId());
        return candidaturaRepository.findByVagaIdOrderById(vagaId).stream().map(CandidaturaResponseDTO::fromEntity).toList();
    }

    public List<CandidaturaResponseDTO> listarMinhas() {
        return candidaturaRepository.findByPerfilMusico_UsuarioIdOrderById(autorizacao.usuarioAtual().getId())
                .stream().map(CandidaturaResponseDTO::fromEntity).toList();
    }

    @Transactional
    public CandidaturaResponseDTO avaliar(Long id, String status) {
        Candidatura candidatura = candidaturaRepository.findById(id).orElseThrow(() -> ApiException.naoEncontrado("Candidatura não encontrada."));
        autorizacao.exigirGestor(candidatura.getVaga().getBandaId());
        if (!"PENDENTE".equals(candidatura.getStatus())) throw ApiException.conflito("Esta candidatura já foi avaliada.");
        candidatura.setStatus(status);
        return CandidaturaResponseDTO.fromEntity(candidatura);
    }
}
