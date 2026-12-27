package com.musicMakers.Projeto.security;

import com.musicMakers.Projeto.config.AutenticacaoFilter;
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
public class CookieAdmin {

    private final boolean https;
    private final String nome;

    public CookieAdmin(@Value("${app.frontend-url}") String frontendUrl) {
        this.https = frontendUrl.startsWith("https://");
        this.nome = https ? "__Host-admin" : "admin";
    }

    public Optional<String> ler(HttpServletRequest request) {
        if (AutenticacaoFilter.veioDeOutroSite(request)) return Optional.empty();
        return Optional.ofNullable(WebUtils.getCookie(request, nome)).map(c -> c.getValue());
    }

    public void gravar(HttpServletResponse response, String valor, Duration validade) {
        response.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(nome, valor)
                .httpOnly(true).secure(https).sameSite("Strict").path("/").maxAge(validade).build().toString());
    }
}
