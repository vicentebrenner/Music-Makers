package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.CandidatoCompativelDTO;
import com.musicMakers.Projeto.domain.dto.VagaRequestDTO;
import com.musicMakers.Projeto.domain.entity.Vaga;
import com.musicMakers.Projeto.service.VagaService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/vagas")
@RequiredArgsConstructor
public class VagaController {

    private final VagaService vagaService;

    @GetMapping
    public List<Vaga> listarAbertas() {
        return vagaService.listarAbertas();
    }

    @GetMapping("/{id}")
    public Vaga buscar(@PathVariable Long id) {
        return vagaService.buscar(id);
    }

    @GetMapping("/banda/{bandaId}")
    public List<Vaga> listarPorBanda(@PathVariable Long bandaId) {
        return vagaService.listarPorBanda(bandaId);
    }

    @GetMapping("/{id}/candidatos-compativeis")
    public List<CandidatoCompativelDTO> buscarCompativeis(@PathVariable Long id) {
        return vagaService.buscarCompativeis(id);
    }

    @PostMapping("/banda/{bandaId}")
    public Vaga criar(@PathVariable Long bandaId, @Valid @RequestBody VagaRequestDTO dados) {
        return vagaService.criar(bandaId, dados);
    }

    @PutMapping("/{id}")
    public Vaga atualizar(@PathVariable Long id, @Valid @RequestBody VagaRequestDTO dados) {
        return vagaService.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        vagaService.excluir(id);
    }
}
