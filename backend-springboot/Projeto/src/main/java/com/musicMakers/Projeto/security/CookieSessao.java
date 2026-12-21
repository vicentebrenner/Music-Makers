package com.musicMakers.Projeto.security;

import com.musicMakers.Projeto.service.SessaoService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;
import org.springframework.web.util.WebUtils;

import java.time.Duration;
import java.util.Optional;

@Component
public class CookieSessao {

    private final boolean https;
    private final String nome;

    public CookieSessao(@Value("${app.frontend-url}") String frontendUrl) {
        this.https = frontendUrl.startsWith("https://");
        // Com __Host- o navegador recusa cookie criado por outro subdomínio.
        this.nome = https ? "__Host-sessao" : "sessao";
    }

    public Optional<String> ler(HttpServletRequest request) {
        return Optional.ofNullable(WebUtils.getCookie(request, nome)).map(c -> c.getValue());
    }

    public void gravar(HttpServletResponse response, String token) {
        enviar(response, token, SessaoService.VALIDADE);
    }

    public void apagar(HttpServletResponse response) {
        enviar(response, "", Duration.ZERO);
    }

    private void enviar(HttpServletResponse response, String valor, Duration validade) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(nome, valor)
                .httpOnly(true).secure(https).sameSite("Strict").path("/").maxAge(validade).build().toString());
    }
}
