package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.CandidaturaRequest;
import com.musicMakers.Projeto.domain.dto.CandidaturaResponseDTO;
import com.musicMakers.Projeto.service.CandidaturaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/candidaturas")
@RequiredArgsConstructor
public class CandidaturaController {

    private final CandidaturaService candidaturaService;

    @GetMapping("/minhas")
    public List<CandidaturaResponseDTO> listarMinhas() {
        return candidaturaService.listarMinhas();
    }

    @GetMapping("/vaga/{vagaId}")
    public List<CandidaturaResponseDTO> listarPorVaga(@PathVariable Long vagaId) {
        return candidaturaService.listarPorVaga(vagaId);
    }

    @PostMapping
    public CandidaturaResponseDTO candidatar(@Valid @RequestBody CandidaturaRequest dados) {
        return candidaturaService.candidatar(dados.vagaId());
    }

    @PutMapping("/{id}/aprovar")
    public CandidaturaResponseDTO aprovar(@PathVariable Long id) {
        return candidaturaService.avaliar(id, "APROVADO");
    }

    @PutMapping("/{id}/rejeitar")
    public CandidaturaResponseDTO rejeitar(@PathVariable Long id) {
        return candidaturaService.avaliar(id, "REJEITADO");
    }
}
