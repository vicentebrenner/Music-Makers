package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.PerfilGestorCompletoResponseDTO;
import com.musicMakers.Projeto.domain.dto.PerfilGestorUpdateDTO;
import com.musicMakers.Projeto.service.PerfilGestorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/gestores")
@RequiredArgsConstructor
public class PerfilGestorController {

    private final PerfilGestorService perfilService;

    @GetMapping("/usuario/{usuarioId}")
    public PerfilGestorCompletoResponseDTO buscar(@PathVariable Long usuarioId) {
        return perfilService.buscar(usuarioId);
    }

    @PostMapping("/usuario/{usuarioId}/completo")
    public PerfilGestorCompletoResponseDTO salvar(@PathVariable Long usuarioId, @Valid @RequestBody PerfilGestorUpdateDTO dados) {
        return perfilService.salvar(usuarioId, dados);
    }
}
