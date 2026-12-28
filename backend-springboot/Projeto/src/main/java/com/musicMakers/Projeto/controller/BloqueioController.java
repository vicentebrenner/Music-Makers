package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.BloqueioRequest;
import com.musicMakers.Projeto.service.BloqueioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bloqueios")
@RequiredArgsConstructor
public class BloqueioController {

    private final BloqueioService bloqueios;

    @GetMapping
    public List<BloqueioService.Bloqueado> listar() {
        return bloqueios.listar();
    }

    @PostMapping
    public void bloquear(@Valid @RequestBody BloqueioRequest dados) {
        bloqueios.bloquear(dados.origem(), dados.alvo());
    }

    @DeleteMapping("/{id}")
    public void desbloquear(@PathVariable Long id) {
        bloqueios.desbloquear(id);
    }
}
