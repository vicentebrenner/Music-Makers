package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.BandaPublicaResponse;
import com.musicMakers.Projeto.domain.dto.ConviteAbertoResponse;
import com.musicMakers.Projeto.domain.dto.PerfilPublicoResponse;
import com.musicMakers.Projeto.domain.dto.VagaResponse;
import com.musicMakers.Projeto.service.ConviteService;
import com.musicMakers.Projeto.service.PublicoService;
import com.musicMakers.Projeto.service.VagaService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

// Aberto a quem não tem conta: aqui só entra leitura.
@RestController
@RequestMapping("/api/publico")
@RequiredArgsConstructor
public class PublicoController {

    private final PublicoService publicoService;
    private final VagaService vagaService;
    private final ConviteService conviteService;

    @GetMapping("/musicos/{username}")
    public PerfilPublicoResponse musico(@PathVariable String username) {
        return publicoService.musico(username);
    }

    @GetMapping("/bandas/{endereco}")
    public BandaPublicaResponse banda(@PathVariable String endereco) {
        return publicoService.banda(endereco);
    }

    @GetMapping("/convites/{token}")
    public ConviteAbertoResponse convite(@PathVariable String token) {
        return conviteService.abrirLink(token);
    }

    @GetMapping("/vagas/{id}")
    public VagaResponse vaga(@PathVariable Long id) {
        return vagaService.buscar(id);
    }
}
