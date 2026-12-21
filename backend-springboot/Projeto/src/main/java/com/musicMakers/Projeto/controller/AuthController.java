package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.CadastroRequest;
import com.musicMakers.Projeto.domain.dto.GoogleRequest;
import com.musicMakers.Projeto.domain.dto.LoginRequest;
import com.musicMakers.Projeto.domain.dto.LoginResponse;
import com.musicMakers.Projeto.domain.dto.NovaSenhaRequest;
import com.musicMakers.Projeto.domain.dto.RecuperarSenhaRequest;
import com.musicMakers.Projeto.domain.dto.StatusResponse;
import com.musicMakers.Projeto.service.AuthService;
import com.musicMakers.Projeto.service.PasswordResetService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final PasswordResetService passwordResetService;

    @PostMapping("/login")
    public LoginResponse entrar(@Valid @RequestBody LoginRequest dados, HttpServletRequest request) {
        return authService.entrar(dados, request.getRemoteAddr());
    }

    @PostMapping("/register")
    public void cadastrar(@Valid @RequestBody CadastroRequest dados) {
        authService.cadastrar(dados);
    }

    @PostMapping("/google")
    public LoginResponse entrarComGoogle(@Valid @RequestBody GoogleRequest dados) {
        return authService.entrarComGoogle(dados.credential());
    }

    @PostMapping("/forgot-password")
    public String recuperarSenha(@Valid @RequestBody RecuperarSenhaRequest dados, HttpServletRequest request) {
        return passwordResetService.solicitar(dados.email(), request.getRemoteAddr());
    }

    @PostMapping("/reset-password")
    public void redefinirSenha(@Valid @RequestBody NovaSenhaRequest dados) {
        passwordResetService.redefinir(dados);
    }

    @GetMapping("/me/status")
    public StatusResponse status() {
        return authService.status();
    }
}
