package com.musicMakers.Projeto.controller;

import org.springframework.web.bind.annotation.RequestParam;
import com.musicMakers.Projeto.domain.dto.PainelResponse;
import com.musicMakers.Projeto.service.PainelService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/painel")
@RequiredArgsConstructor
public class PainelController {

    private final PainelService painelService;

    @GetMapping
    public PainelResponse resumo(@RequestParam(required = false) Long banda) {
        return painelService.resumo(banda);
    }
}
