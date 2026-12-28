package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.AlterarTipoRequest;
import com.musicMakers.Projeto.service.ModoTeste;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@Hidden
@RestController
@RequestMapping("/api/teste")
@RequiredArgsConstructor
public class ModoTesteController {

    private final ModoTeste modo;

    @GetMapping
    public ModoTeste.Estado estado() {
        return modo.estado();
    }

    @PutMapping
    public ModoTeste.Estado trocar(@Valid @RequestBody AlterarTipoRequest dados) {
        return modo.trocar(dados.tipoUsuario());
    }

    @PostMapping("/recomeco")
    public ModoTeste.Estado recomecar() {
        return modo.recomecar();
    }

    @DeleteMapping
    public void desligar() {
        modo.desligar();
    }
}
