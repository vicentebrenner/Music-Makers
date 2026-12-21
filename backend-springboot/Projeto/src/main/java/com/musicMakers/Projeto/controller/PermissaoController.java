package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.MembroResponse;
import com.musicMakers.Projeto.service.PermissaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/permissoes")
@RequiredArgsConstructor
public class PermissaoController {

    private final PermissaoService permissaoService;

    @GetMapping("/membro/{membroId}")
    public Map<String, Boolean> buscar(@PathVariable Long membroId) {
        return permissaoService.buscar(membroId);
    }

    @PutMapping("/membro/{membroId}")
    public Map<String, Boolean> salvar(@PathVariable Long membroId, @RequestBody Map<String, Boolean> permissoes) {
        return permissaoService.salvar(membroId, permissoes);
    }

    @GetMapping("/banda/{bandaId}")
    public List<MembroResponse> listarDaBanda(@PathVariable Long bandaId) {
        return permissaoService.listarDaBanda(bandaId);
    }
}
