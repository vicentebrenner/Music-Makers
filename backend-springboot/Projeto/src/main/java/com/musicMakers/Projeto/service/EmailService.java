package com.musicMakers.Projeto.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.HtmlUtils;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Service
public class EmailService {

    private final RestClient resend;
    private final String remetente;
    private final String modeloRedefinicao;

    public EmailService(@Value("${resend.api-key}") String apiKey, @Value("${resend.from-email}") String remetente) throws IOException {
        var http = new SimpleClientHttpRequestFactory();
        http.setConnectTimeout(Duration.ofSeconds(5));
        http.setReadTimeout(Duration.ofSeconds(5));
        this.resend = RestClient.builder()
                .baseUrl("https://api.resend.com")
                .requestFactory(http)
                .defaultHeaders(h -> h.setBearerAuth(apiKey))
                .build();
        this.remetente = remetente;
        this.modeloRedefinicao = new ClassPathResource("emails/redefinir-senha.html").getContentAsString(StandardCharsets.UTF_8);
    }

    // Em segundo plano: o tempo de resposta não pode revelar se o e-mail tem cadastro.
    public void enviarRedefinicaoSenha(String destinatario, String nome, String link) {
        String html = modeloRedefinicao
                .replace("{{nome}}", HtmlUtils.htmlEscape(nome.trim().split(" ")[0]))
                .replace("{{link}}", link);
        CompletableFuture.runAsync(() -> {
            try {
                resend.post().uri("/emails")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of(
                                "from", remetente,
                                "to", List.of(destinatario),
                                "subject", "Redefinição de senha - Music Makers",
                                "html", html))
                        .retrieve()
                        .toBodilessEntity();
            } catch (RestClientException e) {
                log.error("Falha ao enviar e-mail de redefinição de senha", e);
            }
        });
    }
}
