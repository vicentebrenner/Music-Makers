package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.ConviteRequest;
import com.musicMakers.Projeto.domain.dto.ConviteResponse;
import com.musicMakers.Projeto.domain.dto.LinkConviteResponse;
import com.musicMakers.Projeto.domain.entity.MembroBanda;
import com.musicMakers.Projeto.service.ConviteService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/convites")
@RequiredArgsConstructor
public class ConviteController {

    private final ConviteService conviteService;

    @GetMapping("/pendentes")
    public List<ConviteResponse> listarPendentes() {
        return conviteService.listarPendentes();
    }

    @GetMapping("/enviados/{bandaId}")
    public List<ConviteResponse> listarEnviados(@PathVariable Long bandaId) {
        return conviteService.listarEnviados(bandaId);
    }

    @PostMapping
    public ConviteResponse enviar(@Valid @RequestBody ConviteRequest dados) {
        return conviteService.enviar(dados);
    }

    @PutMapping("/{id}/aceitar")
    public Map<String, Object> aceitar(@PathVariable Long id) {
        MembroBanda membro = conviteService.aceitar(id);
        return Map.of("membroId", membro.getId(), "bandaId", membro.getBanda().getId(), "gestor", false);
    }

    @PutMapping("/{id}/recusar")
    public void recusar(@PathVariable Long id) {
        conviteService.recusar(id);
    }

    @GetMapping("/link/{bandaId}")
    public LinkConviteResponse link(@PathVariable Long bandaId) {
        return conviteService.link(bandaId);
    }

    @PostMapping("/link/{bandaId}")
    public LinkConviteResponse criarLink(@PathVariable Long bandaId) {
        return conviteService.criarLink(bandaId);
    }

    @DeleteMapping("/link/{bandaId}")
    public void desligarLink(@PathVariable Long bandaId) {
        conviteService.desligarLink(bandaId);
    }

    @PostMapping("/link/{token}/entrar")
    public Map<String, Object> entrarPeloLink(@PathVariable String token) {
        return Map.of("bandaId", conviteService.entrarPeloLink(token).getBanda().getId());
    }

    @DeleteMapping("/{id}")
    public void cancelar(@PathVariable Long id) {
        conviteService.cancelar(id);
    }
}
