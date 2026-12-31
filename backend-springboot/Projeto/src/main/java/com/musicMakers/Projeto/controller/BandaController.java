package com.musicMakers.Projeto.controller;

import java.time.LocalDate;
import com.musicMakers.Projeto.service.HistoricoService;
import com.musicMakers.Projeto.domain.entity.Historico;
import com.musicMakers.Projeto.domain.dto.HistoricoResponse;
import com.musicMakers.Projeto.domain.dto.IntegranteResponse;
import com.musicMakers.Projeto.domain.dto.IntegranteRequest;
import com.musicMakers.Projeto.domain.dto.MinhaBandaResponse;
import com.musicMakers.Projeto.service.MembroService;
import java.util.List;
import com.musicMakers.Projeto.domain.dto.BandaRequest;
import com.musicMakers.Projeto.domain.dto.BandaResumo;
import com.musicMakers.Projeto.domain.dto.BandaUpdateDTO;
import com.musicMakers.Projeto.domain.dto.PaginaDaBandaResponse;
import com.musicMakers.Projeto.service.BandaService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bandas")
@RequiredArgsConstructor
public class BandaController {

    private final BandaService bandaService;
    private final MembroService membroService;
    private final HistoricoService historicoService;

    @GetMapping
    public List<MinhaBandaResponse> minhas() {
        return membroService.minhasBandas();
    }

    @GetMapping("/{id}/membros")
    public List<IntegranteResponse> listarMembros(@PathVariable Long id) {
        return membroService.listar(id);
    }

    @GetMapping("/{id}/historico")
    public HistoricoResponse historico(@PathVariable Long id, @RequestParam(required = false) Historico.Tela tela, @RequestParam(required = false) Long pessoa,
                                       @RequestParam(required = false) LocalDate dia, @RequestParam(required = false) Integer dias, @RequestParam(required = false) Long antesDe) {
        return historicoService.listar(id, tela, pessoa, dia, dias, antesDe);
    }

    @PutMapping("/membros/{membroId}")
    public void atualizarMembro(@PathVariable Long membroId, @Valid @RequestBody IntegranteRequest dados) {
        membroService.atualizar(membroId, dados);
    }

    @DeleteMapping("/{id}/saida")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void sair(@PathVariable Long id, @RequestParam(required = false) Long novoDono) {
        membroService.sair(id, novoDono);
    }

    @PutMapping("/{id}/dono/{membroId}")
    public void passarBanda(@PathVariable Long id, @PathVariable Long membroId) {
        membroService.passarBanda(id, membroId);
    }

    @GetMapping("/{id}")
    public PaginaDaBandaResponse buscar(@PathVariable Long id) {
        return bandaService.buscar(id);
    }

    @PostMapping
    public BandaResumo criar(@Valid @RequestBody BandaRequest dados) {
        return bandaService.criar(dados);
    }

    @PutMapping("/{id}")
    public BandaResumo atualizar(@PathVariable Long id, @Valid @RequestBody BandaUpdateDTO dados) {
        return bandaService.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        bandaService.excluir(id);
    }

    @DeleteMapping("/membros/{membroId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerMembro(@PathVariable Long membroId) {
        membroService.remover(membroId);
    }
}
