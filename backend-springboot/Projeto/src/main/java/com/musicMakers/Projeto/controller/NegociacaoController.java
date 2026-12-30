package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.EtapaRequest;
import com.musicMakers.Projeto.domain.dto.NegociacaoRequest;
import com.musicMakers.Projeto.domain.dto.NegociacaoResponse;
import com.musicMakers.Projeto.domain.dto.ShowFechadoRequest;
import com.musicMakers.Projeto.service.NegociacaoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/negociacoes")
@RequiredArgsConstructor
public class NegociacaoController {

    private final NegociacaoService negociacaoService;

    @GetMapping("/banda/{bandaId}")
    public List<NegociacaoResponse> listar(@PathVariable Long bandaId) {
        return negociacaoService.listar(bandaId);
    }

    @PostMapping("/banda/{bandaId}")
    @ResponseStatus(HttpStatus.CREATED)
    public void criar(@PathVariable Long bandaId, @Valid @RequestBody NegociacaoRequest dados) {
        negociacaoService.criar(bandaId, dados);
    }

    @GetMapping("/{id}/etapas")
    public List<NegociacaoResponse.Passagem> etapas(@PathVariable Long id) {
        return negociacaoService.etapas(id);
    }

    @PutMapping("/{id}")
    public void atualizar(@PathVariable Long id, @Valid @RequestBody NegociacaoRequest dados) {
        negociacaoService.atualizar(id, dados);
    }

    @PutMapping("/{id}/etapa")
    public void mudarEtapa(@PathVariable Long id, @Valid @RequestBody EtapaRequest dados) {
        negociacaoService.mudarEtapa(id, dados);
    }

    @PostMapping("/{id}/show")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Long> criarShow(@PathVariable Long id, @Valid @RequestBody ShowFechadoRequest dados) {
        return Map.of("eventoId", negociacaoService.criarShow(id, dados));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        negociacaoService.excluir(id);
    }
}
