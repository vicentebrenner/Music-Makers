package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.FinanceiroRequest;
import com.musicMakers.Projeto.domain.dto.FinanceiroUpdateDTO;
import com.musicMakers.Projeto.domain.entity.Financeiro;
import com.musicMakers.Projeto.service.FinanceiroService;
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
@RequestMapping("/api/financeiro")
@RequiredArgsConstructor
public class FinanceiroController {

    private final FinanceiroService financeiroService;

    @GetMapping("/banda/{bandaId}")
    public List<Financeiro> listar(@PathVariable Long bandaId) {
        return financeiroService.listar(bandaId);
    }

    @PostMapping("/banda/{bandaId}")
    public Financeiro adicionar(@PathVariable Long bandaId, @Valid @RequestBody FinanceiroRequest dados) {
        return financeiroService.adicionar(bandaId, dados);
    }

    @PutMapping("/{id}")
    public Financeiro atualizar(@PathVariable Long id, @Valid @RequestBody FinanceiroUpdateDTO dados) {
        return financeiroService.atualizar(id, dados);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        financeiroService.excluir(id);
    }
}
