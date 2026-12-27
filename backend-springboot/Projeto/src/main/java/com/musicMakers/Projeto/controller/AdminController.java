package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.GoogleRequest;
import com.musicMakers.Projeto.security.CookieAdmin;
import com.musicMakers.Projeto.security.LimiteTentativas;
import com.musicMakers.Projeto.service.AdminService;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

// O endereço vem de ADMIN_CAMINHO. Sem ele, ou curto demais para ser secreto, a área não existe.
@Hidden
@RestController
@RequestMapping("/${admin.caminho}")
@ConditionalOnExpression(AdminController.LIGADA)
@RequiredArgsConstructor
public class AdminController {

    public record Sessao(String email) {
    }

    static final String LIGADA = "'${admin.caminho}'.matches('[\\w-]{32,}')";

    private final AdminService admin;
    private final LimiteTentativas limite;
    private final CookieAdmin cookie;

    @GetMapping
    public ResponseEntity<String> pagina() throws IOException {
        return ResponseEntity.ok().contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8))
                .cacheControl(CacheControl.noStore()).header("X-Robots-Tag", "noindex")
                .body(new ClassPathResource("static/admin.html").getContentAsString(StandardCharsets.UTF_8));
    }

    @PostMapping("/api/sessao")
    public Sessao entrar(@Valid @RequestBody GoogleRequest dados, HttpServletRequest request, HttpServletResponse response) {
        limite.verificar("admin", request.getRemoteAddr());
        limite.registrar("admin", request.getRemoteAddr());
        String token = admin.entrar(dados.credential());
        cookie.gravar(response, token, AdminService.VALIDADE);
        return new Sessao(admin.ler(token).orElseThrow());
    }

    @GetMapping("/api/sessao")
    public ResponseEntity<Sessao> atual(HttpServletRequest request) {
        return cookie.ler(request).flatMap(admin::ler).map(email -> ResponseEntity.ok(new Sessao(email)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @DeleteMapping("/api/sessao")
    public void sair(HttpServletRequest request, HttpServletResponse response) {
        cookie.ler(request).ifPresent(admin::sair);
        cookie.gravar(response, "", Duration.ZERO);
    }
}
