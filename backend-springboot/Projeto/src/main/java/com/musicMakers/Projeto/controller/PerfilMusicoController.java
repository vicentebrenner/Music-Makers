package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.PerfilCompletoResponseDTO;
import com.musicMakers.Projeto.domain.dto.PerfilUpdateDTO;
import com.musicMakers.Projeto.service.PerfilMusicoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/musicos")
@RequiredArgsConstructor
public class PerfilMusicoController {

    private final PerfilMusicoService perfilService;

    @GetMapping("/usuario/{usuarioId}")
    public PerfilCompletoResponseDTO buscar(@PathVariable Long usuarioId) {
        return perfilService.buscar(usuarioId);
    }

    @PostMapping("/usuario/{usuarioId}/completo")
    public PerfilCompletoResponseDTO salvar(@PathVariable Long usuarioId, @Valid @RequestBody PerfilUpdateDTO dados) {
        return perfilService.salvar(usuarioId, dados);
    }
}
