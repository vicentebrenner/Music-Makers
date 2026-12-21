package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.CandidaturaRequest;
import com.musicMakers.Projeto.domain.dto.CandidaturaResponse;
import com.musicMakers.Projeto.service.CandidaturaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/candidaturas")
@RequiredArgsConstructor
public class CandidaturaController {

    private final CandidaturaService candidaturaService;

    @GetMapping("/minhas")
    public List<CandidaturaResponse> listarMinhas() {
        return candidaturaService.listarMinhas();
    }

    @GetMapping("/vaga/{vagaId}")
    public List<CandidaturaResponse> listarPorVaga(@PathVariable Long vagaId) {
        return candidaturaService.listarPorVaga(vagaId);
    }

    @PostMapping
    public void candidatar(@Valid @RequestBody CandidaturaRequest dados) {
        candidaturaService.candidatar(dados);
    }

    @PutMapping("/{id}/aprovar")
    public void aprovar(@PathVariable Long id) {
        candidaturaService.avaliar(id, true);
    }

    @PutMapping("/{id}/rejeitar")
    public void rejeitar(@PathVariable Long id) {
        candidaturaService.avaliar(id, false);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desistir(@PathVariable Long id) {
        candidaturaService.desistir(id);
    }
}
