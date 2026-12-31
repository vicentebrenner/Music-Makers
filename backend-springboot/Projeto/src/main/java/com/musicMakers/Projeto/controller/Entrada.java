package com.musicMakers.Projeto.controller;

import com.musicMakers.Projeto.domain.dto.StatusResponse;
import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.CookieSessao;
import com.musicMakers.Projeto.service.AuthService;
import com.musicMakers.Projeto.service.SessaoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

// Abre a sessão no navegador de quem provou ser dono da conta: pela senha, pelo Google ou pelo link do e-mail
@Component
@RequiredArgsConstructor
class Entrada {

    private final AuthService authService;
    private final SessaoService sessaoService;
    private final CookieSessao cookie;

    StatusResponse abrir(Usuario usuario, boolean peloGoogle, HttpServletRequest request, HttpServletResponse response) {
        if (usuario.isSuspensa()) throw ApiException.conflito("Sua conta está suspensa. Dúvidas? Escreva para contato@vicentebrenner.com.");
        cookie.ler(request).ifPresent(sessaoService::encerrar);
        cookie.gravar(response, sessaoService.abrir(usuario, peloGoogle));
        return authService.status(usuario);
    }
}
