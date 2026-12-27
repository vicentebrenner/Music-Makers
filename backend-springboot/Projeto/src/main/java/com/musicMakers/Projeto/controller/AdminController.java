package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.config.AutenticacaoFilter;
import com.musicMakers.Projeto.domain.dto.GoogleRequest;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.LimiteTentativas;
import com.musicMakers.Projeto.service.AdminService;
import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.WebUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

// O endereço vem de ADMIN_CAMINHO. Sem ele, ou curto demais para ser secreto, a área não existe.
@Hidden
@RestController
@RequestMapping("/${admin.caminho}")
@ConditionalOnExpression("'${admin.caminho}'.matches('[\\w-]{32,}')")
public class AdminController {

    public record Sessao(String email) {
    }

    private final AdminService admin;
    private final LimiteTentativas limite;
    private final boolean https;
    private final String cookie;

    public AdminController(AdminService admin, LimiteTentativas limite, @Value("${app.frontend-url}") String frontendUrl) {
        this.admin = admin;
        this.limite = limite;
        this.https = frontendUrl.startsWith("https://");
        this.cookie = https ? "__Host-admin" : "admin";
    }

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
        gravar(response, token, AdminService.VALIDADE);
        return new Sessao(admin.ler(token).orElseThrow());
    }

    @GetMapping("/api/sessao")
    public ResponseEntity<Sessao> atual(HttpServletRequest request) {
        return token(request).flatMap(admin::ler).map(email -> ResponseEntity.ok(new Sessao(email)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @DeleteMapping("/api/sessao")
    public void sair(HttpServletRequest request, HttpServletResponse response) {
        token(request).ifPresent(admin::sair);
        gravar(response, "", Duration.ZERO);
    }

    @GetMapping("/api/registros")
    public List<AdminService.Registro> registros(HttpServletRequest request) {
        exigirAdmin(request);
        return admin.registros();
    }

    private void exigirAdmin(HttpServletRequest request) {
        if (token(request).flatMap(admin::ler).isEmpty()) throw ApiException.naoAutenticado("Sua sessão expirou. Faça login novamente.");
    }

    private Optional<String> token(HttpServletRequest request) {
        if (AutenticacaoFilter.veioDeOutroSite(request)) return Optional.empty();
        return Optional.ofNullable(WebUtils.getCookie(request, cookie)).map(c -> c.getValue());
    }

    private void gravar(HttpServletResponse response, String valor, Duration validade) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(cookie, valor)
                .httpOnly(true).secure(https).sameSite("Strict").path("/").maxAge(validade).build().toString());
    }
}
