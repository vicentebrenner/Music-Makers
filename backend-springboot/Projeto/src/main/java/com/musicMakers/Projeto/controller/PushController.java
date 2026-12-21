package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.InscricaoPushRequest;
import com.musicMakers.Projeto.service.Push;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/push")
@RequiredArgsConstructor
public class PushController {

    private final Push push;

    @GetMapping("/chave")
    public Map<String, String> chave() {
        return Map.of("chave", push.chavePublica());
    }

    @PostMapping
    public void inscrever(@Valid @RequestBody InscricaoPushRequest dados) {
        push.inscrever(dados);
    }

    @DeleteMapping
    public void cancelar(@RequestParam String endpoint) {
        push.cancelar(endpoint);
    }
}
