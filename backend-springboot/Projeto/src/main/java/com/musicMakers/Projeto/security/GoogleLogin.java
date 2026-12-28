package com.musicMakers.Projeto.security;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import com.musicMakers.Projeto.exception.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.security.GeneralSecurityException;
import java.util.List;

@Slf4j
@Component
public class GoogleLogin {

    public record Pessoa(String email, String nome, String foto) {
    }

    private final GoogleIdTokenVerifier verificador;

    public GoogleLogin(@Value("${google.client.id}") String clientId) {
        this.verificador = new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                .setAudience(List.of(clientId))
                .build();
    }

    public Pessoa verificar(String credencial) {
        try {
            var token = verificador.verify(credencial);
            if (token != null && Boolean.TRUE.equals(token.getPayload().getEmailVerified())) {
                var dados = token.getPayload();
                return new Pessoa(dados.getEmail(), (String) dados.get("name"), (String) dados.get("picture"));
            }
        } catch (GeneralSecurityException | IOException | IllegalArgumentException e) {
            log.warn("Falha ao verificar o login do Google", e);
        }
        throw ApiException.naoAutenticado("Não foi possível entrar com o Google.");
    }
}
