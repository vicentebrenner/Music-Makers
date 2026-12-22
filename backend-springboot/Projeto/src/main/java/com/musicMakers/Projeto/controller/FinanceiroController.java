package com.musicMakers.Projeto.controller;

import java.time.LocalDate;
import com.musicMakers.Projeto.domain.dto.FinanceiroRequest;
import com.musicMakers.Projeto.domain.dto.FinanceiroUpdateDTO;
import com.musicMakers.Projeto.domain.dto.FinanceiroResponse;
import com.musicMakers.Projeto.domain.dto.MesCaixaResponse;
import com.musicMakers.Projeto.service.FinanceiroService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/financeiro")
@RequiredArgsConstructor
public class FinanceiroController {

    private final FinanceiroService financeiroService;

    @GetMapping("/banda/{bandaId}")
    public List<FinanceiroResponse> listar(@PathVariable Long bandaId, @RequestParam(required = false) LocalDate de,
                                           @RequestParam(required = false) LocalDate ate) {
        return financeiroService.listar(bandaId, de, ate);
    }

    @GetMapping("/banda/{bandaId}/meses")
    public List<MesCaixaResponse> porMes(@PathVariable Long bandaId) {
        return financeiroService.porMes(bandaId);
    }

    @PostMapping("/banda/{bandaId}")
    public FinanceiroResponse adicionar(@PathVariable Long bandaId, @Valid @RequestBody FinanceiroRequest dados) {
        return financeiroService.adicionar(bandaId, dados);
    }

    @PutMapping("/{id}")
    public FinanceiroResponse atualizar(@PathVariable Long id, @Valid @RequestBody FinanceiroUpdateDTO dados) {
        return financeiroService.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        financeiroService.excluir(id);
    }
}
