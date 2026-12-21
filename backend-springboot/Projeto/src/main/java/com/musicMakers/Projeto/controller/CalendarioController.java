package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.CalendarioResponse;
import com.musicMakers.Projeto.service.CalendarioService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/calendario")
@RequiredArgsConstructor
public class CalendarioController {

    private final CalendarioService calendarioService;

    @GetMapping
    public CalendarioResponse situacao() {
        return calendarioService.situacao();
    }

    @PostMapping
    public CalendarioResponse criar() {
        return calendarioService.criar();
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desligar() {
        calendarioService.desligar();
    }

    // Aberto: quem busca é o Google ou o celular, sem sessão. O token no endereço é a permissão.
    @GetMapping(value = "/{token}.ics", produces = "text/calendar;charset=UTF-8")
    public String exportar(@PathVariable String token) {
        return calendarioService.exportar(token);
    }
}
