package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Usuario;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Service
public class EmailService {

    private record Texto(String assunto, String titulo, String texto, String botao, String rodape) {
    }

    private final RestClient resend;
    private final String remetente;
    private final String modelo;
    private final Map<String, Map<String, Texto>> textos;

    public EmailService(@Value("${resend.url}") String url, @Value("${resend.api-key}") String apiKey,
                        @Value("${resend.from-email}") String remetente, ObjectMapper json) throws IOException {
        var http = new SimpleClientHttpRequestFactory();
        http.setConnectTimeout(Duration.ofSeconds(5));
        http.setReadTimeout(Duration.ofSeconds(5));
        this.resend = RestClient.builder()
                .baseUrl(url)
                .requestFactory(http)
                .defaultHeaders(h -> h.setBearerAuth(apiKey))
                .build();
        this.remetente = remetente;
        this.modelo = ler("emails/modelo.html");
        this.textos = json.readValue(ler("emails/textos.json"), new TypeReference<>() {
        });
    }

    // Em segundo plano: o tempo de resposta não pode revelar se o e-mail tem cadastro.
    public void enviar(String mensagem, Usuario usuario, String link) {
        String idioma = "en".equals(usuario.getIdioma()) ? "en" : "pt-BR";
        Texto texto = textos.get(idioma).get(mensagem);
        // Só letras: o nome é livre e não pode levar endereço de site para a caixa de outra pessoa.
        String nome = usuario.getNome().trim().split("\\s+")[0].replaceAll("[^\\p{L}'-]", "").replace("'", "&#39;");
        String html = modelo
                .replace("{{idioma}}", idioma)
                .replace("{{titulo}}", texto.titulo())
                .replace("{{texto}}", texto.texto())
                .replace("{{botao}}", texto.botao())
                .replace("{{rodape}}", texto.rodape())
                .replace("{{nome}}", nome)
                .replace("{{link}}", link);
        var corpo = Map.of("from", remetente, "to", List.of(usuario.getEmail()), "subject", texto.assunto(), "html", html);
        CompletableFuture.runAsync(() -> {
            try {
                resend.post().uri("/emails").contentType(MediaType.APPLICATION_JSON).body(corpo).retrieve().toBodilessEntity();
            } catch (RestClientException e) {
                log.error("Falha ao enviar o e-mail {}", mensagem, e);
            }
        });
    }

    private static String ler(String arquivo) throws IOException {
        return new ClassPathResource(arquivo).getContentAsString(StandardCharsets.UTF_8);
    }
}
