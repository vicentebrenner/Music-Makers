package com.musicMakers.Projeto.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.musicMakers.Projeto.domain.dto.MusicaAchadaResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;

// Busca aberta do Deezer, sem chave. As regras deles só permitem uso não comercial e proíbem guardar áudio.
@Slf4j
@Component
public class Deezer {

    private static final int MOSTRA = 5;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final Cache<String, JsonNode> respostas = Caffeine.newBuilder().expireAfterWrite(Duration.ofDays(1)).maximumSize(1_000).build();
    private final String url;
    private final ObjectMapper json;

    public Deezer(@Value("${deezer.url}") String url, ObjectMapper json) {
        this.url = url;
        this.json = json;
    }

    // Fora do ar, a lista vem vazia e a pessoa preenche à mão.
    public List<MusicaAchadaResponse> buscar(String nome) {
        var achadas = new LinkedHashMap<String, MusicaAchadaResponse>();
        for (JsonNode m : consultar("/search?limit=15&q=" + URLEncoder.encode(Campos.semAcento(nome.trim()), StandardCharsets.UTF_8)).path("data")) {
            String titulo = m.path("title").asString(""), artista = m.path("artist").path("name").asString("");
            long id = m.path("id").asLong(0);
            if (titulo.isBlank() || titulo.length() > 255 || artista.length() > 100 || id == 0) continue;
            // A mesma gravação aparece uma vez por disco
            achadas.putIfAbsent(Campos.semAcento(titulo + "|" + artista),
                    new MusicaAchadaResponse(id, titulo, artista, m.path("duration").asInt(0), "https://www.deezer.com/track/" + id, capa(m)));
        }
        return achadas.values().stream().limit(MOSTRA).toList();
    }

    private static String capa(JsonNode musica) {
        String codigo = musica.path("album").path("md5_image").asString("");
        return codigo.matches("[0-9a-f]{32}") ? codigo : null;
    }

    // Zero quando o Deezer não sabe.
    public int andamento(long id) {
        long bpm = Math.round(consultar("/track/" + id).path("bpm").asDouble(0));
        return bpm > 0 && bpm <= 400 ? (int) bpm : 0;
    }

    private JsonNode consultar(String caminho) {
        JsonNode resposta = respostas.get(caminho, this::pedir);
        return resposta == null ? json.createObjectNode() : resposta;
    }

    // Só a resposta boa fica guardada: nulo não entra na memória.
    private JsonNode pedir(String caminho) {
        try {
            var resposta = http.send(HttpRequest.newBuilder(URI.create(url + caminho)).timeout(Duration.ofSeconds(4)).build(), BodyHandlers.ofString());
            JsonNode corpo = resposta.statusCode() == 200 ? json.readTree(resposta.body()) : null;
            if (corpo != null && !corpo.has("error")) return corpo;
            log.warn("Deezer recusou a busca: {}", resposta.statusCode());
        } catch (IOException | JacksonException e) {
            log.warn("Falha ao falar com o Deezer: {}", e.getClass().getSimpleName());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return null;
    }
}
