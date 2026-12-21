package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.AvisosResponse;
import com.musicMakers.Projeto.service.AvisoService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/avisos")
@RequiredArgsConstructor
public class AvisoController {

    private final AvisoService avisoService;

    @GetMapping
    public AvisosResponse listar() {
        return avisoService.listar();
    }

    @PutMapping("/lidos")
    public void marcarLidos(@RequestParam Long ate) {
        avisoService.marcarLidos(ate);
    }
}
