package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.ArquivoRequest;
import com.musicMakers.Projeto.domain.dto.ArquivoResponse;
import com.musicMakers.Projeto.domain.dto.LinkArquivoResponse;
import com.musicMakers.Projeto.service.ArquivoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/arquivos")
@RequiredArgsConstructor
public class ArquivoController {

    private final ArquivoService arquivoService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LinkArquivoResponse criar(@Valid @RequestBody ArquivoRequest dados) {
        return arquivoService.criar(dados);
    }

    @PutMapping("/{id}/pronto")
    public ArquivoResponse confirmar(@PathVariable Long id) {
        return arquivoService.confirmar(id);
    }

    @GetMapping("/{id}")
    public LinkArquivoResponse abrir(@PathVariable Long id) {
        return arquivoService.abrir(id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id) {
        arquivoService.excluir(id);
    }
}
