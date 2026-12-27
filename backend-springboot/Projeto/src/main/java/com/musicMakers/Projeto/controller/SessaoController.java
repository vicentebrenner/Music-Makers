package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.security.LimiteTentativas;
import com.musicMakers.Projeto.service.Demonstracao;

import com.musicMakers.Projeto.domain.dto.GoogleRequest;
import com.musicMakers.Projeto.domain.dto.LoginRequest;
import com.musicMakers.Projeto.domain.dto.StatusResponse;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.CookieSessao;
import com.musicMakers.Projeto.service.AcessoService;
import com.musicMakers.Projeto.service.AuthService;
import com.musicMakers.Projeto.service.SessaoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sessao")
@RequiredArgsConstructor
public class SessaoController {

    private final AuthService authService;
    private final SessaoService sessaoService;
    private final CookieSessao cookie;
    private final Demonstracao demonstracao;
    private final LimiteTentativas limite;
    private final AcessoService acessoService;

    @PostMapping
    public StatusResponse entrar(@Valid @RequestBody LoginRequest dados, HttpServletRequest request, HttpServletResponse response) {
        Usuario usuario = authService.autenticar(dados, request.getRemoteAddr());
        if (!usuario.isEmailVerificado()) throw ApiException.acessoNegado("Confirme seu e-mail para entrar.");
        return abrir(usuario, request, response);
    }

    @PostMapping("/google")
    public StatusResponse entrarComGoogle(@Valid @RequestBody GoogleRequest dados, HttpServletRequest request, HttpServletResponse response) {
        return abrir(authService.autenticarComGoogle(dados), request, response);
    }

    // Qualquer pessoa entra na banda fictícia, só para olhar.
    @PostMapping("/demonstracao")
    public StatusResponse entrarNaDemonstracao(HttpServletRequest request, HttpServletResponse response) {
        limite.verificar("demonstracao", request.getRemoteAddr());
        limite.registrar("demonstracao", request.getRemoteAddr());
        Usuario conta = demonstracao.conta();
        acessoService.registrarDemonstracao();
        return abrir(conta, request, response);
    }

    // Sem sessão devolve 204, para a página inicial não gerar erro para quem só está visitando.
    @GetMapping
    public ResponseEntity<StatusResponse> atual(@AuthenticationPrincipal Object usuario) {
        return usuario instanceof Usuario u ? ResponseEntity.ok(authService.status(u)) : ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public void sair(HttpServletRequest request, HttpServletResponse response) {
        cookie.ler(request).ifPresent(sessaoService::encerrar);
        cookie.apagar(response);
    }

    private StatusResponse abrir(Usuario usuario, HttpServletRequest request, HttpServletResponse response) {
        if (usuario.isSuspensa()) throw ApiException.conflito("Sua conta está suspensa. Dúvidas? Escreva para contato@vicentebrenner.com.");
        cookie.ler(request).ifPresent(sessaoService::encerrar);
        cookie.gravar(response, sessaoService.abrir(usuario));
        return authService.status(usuario);
    }
}
