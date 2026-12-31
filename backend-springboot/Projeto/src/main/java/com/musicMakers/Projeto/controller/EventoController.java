package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.service.CacheService;
import com.musicMakers.Projeto.service.SetlistService;
import com.musicMakers.Projeto.domain.dto.CacheResponse;
import com.musicMakers.Projeto.domain.dto.CacheRequest;
import com.musicMakers.Projeto.domain.dto.SetlistResponse;
import com.musicMakers.Projeto.domain.dto.SetlistRequest;
import com.musicMakers.Projeto.domain.dto.AgendaResponse;
import com.musicMakers.Projeto.domain.dto.ConflitoResponse;
import com.musicMakers.Projeto.domain.dto.EventoRequest;
import com.musicMakers.Projeto.domain.dto.PendenciasResponse;
import com.musicMakers.Projeto.domain.dto.PresencaRequest;
import com.musicMakers.Projeto.service.EventoService;
import com.musicMakers.Projeto.service.NegociacaoService;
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
    private final SetlistService setlistService;
    private final CacheService cacheService;
    private final NegociacaoService negociacaoService;

    @GetMapping("/banda/{bandaId}")
    public AgendaResponse listar(@PathVariable Long bandaId, @RequestParam LocalDate de, @RequestParam LocalDate ate) {
        return eventoService.listar(bandaId, de, ate);
    }

    @GetMapping("/banda/{bandaId}/conflitos")
    public ConflitoResponse conflitos(@PathVariable Long bandaId, @RequestParam LocalDateTime inicio, @RequestParam LocalDateTime fim,
                                      @RequestParam(required = false) Long ignorar) {
        return eventoService.conflitos(bandaId, inicio, fim, ignorar);
    }

    @GetMapping("/{id}")
    public AgendaResponse buscar(@PathVariable Long id) {
        return eventoService.buscar(id);
    }

    @GetMapping("/{id}/setlist")
    public SetlistResponse setlist(@PathVariable Long id) {
        return setlistService.buscar(id);
    }

    @PutMapping("/{id}/setlist")
    public void salvarSetlist(@PathVariable Long id, @Valid @RequestBody SetlistRequest dados) {
        setlistService.salvar(id, dados.musicas(), dados.antes());
    }

    @GetMapping("/{id}/cache")
    public CacheResponse cache(@PathVariable Long id) {
        return cacheService.buscar(id);
    }

    @PutMapping("/{id}/cache")
    public void dividirCache(@PathVariable Long id, @Valid @RequestBody CacheRequest dados) {
        cacheService.dividir(id, dados.partes());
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
    public void excluir(@PathVariable Long id, @RequestParam(defaultValue = "UM") Alcance alcance, @RequestParam boolean avisar,
                        @RequestParam(defaultValue = "false") boolean cancelar) {
        if (cancelar) negociacaoService.cancelarShow(id, alcance, avisar);
        else eventoService.excluir(id, alcance, avisar);
    }

    // O que excluir o show deixaria para trás
    @GetMapping("/{id}/pendencias")
    public PendenciasResponse pendencias(@PathVariable Long id, @RequestParam(defaultValue = "UM") Alcance alcance) {
        return negociacaoService.pendencias(id, alcance);
    }

    @PostMapping("/{id}/cobranca")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cobrar(@PathVariable Long id) {
        eventoService.cobrar(id);
    }

    @PutMapping("/{id}/presenca")
    public void responder(@PathVariable Long id, @Valid @RequestBody PresencaRequest dados) {
        eventoService.responder(id, dados.resposta());
    }
}
