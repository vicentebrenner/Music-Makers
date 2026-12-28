package com.musicMakers.Projeto.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.Optional;

// O endereço vem assinado pelo Google. Mesmo assim, o servidor só baixa do site de fotos dele e não segue desvio
@Slf4j
@Component
public class FotoDoGoogle {

    private static final int MAXIMO = 300 * 1024;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).followRedirects(HttpClient.Redirect.NEVER).build();

    // Fora do ar ou sem foto, a pessoa entra do mesmo jeito.
    public Optional<byte[]> baixar(String endereco) {
        return endereco(endereco).flatMap(uri -> {
            try {
                var resposta = http.send(HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(3)).build(), BodyHandlers.ofInputStream());
                try (var corpo = resposta.body()) {
                    byte[] foto = corpo.readNBytes(MAXIMO + 1);
                    return resposta.statusCode() == 200 && foto.length <= MAXIMO ? Optional.of(foto) : Optional.empty();
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            } catch (IOException e) {
                log.warn("A foto do Google não veio: {}", e.toString());
            }
            return Optional.empty();
        });
    }

    // O fim do endereço diz o tamanho: 512 px, quadrada e em JPEG
    static Optional<URI> endereco(String original) {
        if (original == null || !original.matches("https://lh\\d\\.googleusercontent\\.com/[\\w/.~-]+(=[\\w-]*)?")) return Optional.empty();
        return Optional.of(URI.create(original.replaceFirst("=[\\w-]*$", "") + "=s512-c-rj"));
    }
}
