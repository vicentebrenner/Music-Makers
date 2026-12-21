package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.AgendaResponse;
import com.musicMakers.Projeto.domain.dto.ConflitoResponse;
import com.musicMakers.Projeto.domain.dto.EventoRequest;
import com.musicMakers.Projeto.domain.dto.PresencaRequest;
import com.musicMakers.Projeto.service.EventoService;
import com.musicMakers.Projeto.service.EventoService.Alcance;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/eventos")
@RequiredArgsConstructor
public class EventoController {

    private final EventoService eventoService;

    @GetMapping("/banda/{bandaId}")
    public AgendaResponse listar(@PathVariable Long bandaId, @RequestParam LocalDate de, @RequestParam LocalDate ate) {
        return eventoService.listar(bandaId, de, ate);
    }

    @GetMapping("/banda/{bandaId}/conflitos")
    public ConflitoResponse conflitos(@PathVariable Long bandaId, @RequestParam LocalDateTime inicio, @RequestParam LocalDateTime fim,
                                      @RequestParam(required = false) Long ignorar) {
        return eventoService.conflitos(bandaId, inicio, fim, ignorar);
    }

    @PostMapping("/banda/{bandaId}")
    @ResponseStatus(HttpStatus.CREATED)
    public void criar(@PathVariable Long bandaId, @Valid @RequestBody EventoRequest dados) {
        eventoService.criar(bandaId, dados);
    }

    @PutMapping("/{id}")
    public void atualizar(@PathVariable Long id, @Valid @RequestBody EventoRequest dados, @RequestParam(defaultValue = "UM") Alcance alcance) {
        eventoService.atualizar(id, dados, alcance);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void excluir(@PathVariable Long id, @RequestParam(defaultValue = "UM") Alcance alcance, @RequestParam boolean avisar) {
        eventoService.excluir(id, alcance, avisar);
    }

    @PutMapping("/{id}/presenca")
    public void responder(@PathVariable Long id, @Valid @RequestBody PresencaRequest dados) {
        eventoService.responder(id, dados.resposta());
    }
}
