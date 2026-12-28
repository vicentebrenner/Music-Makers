package com.musicMakers.Projeto.service;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DeezerTest {

    private final List<String> pedidos = new ArrayList<>();
    private String corpo;
    private HttpServer servidor;
    private Deezer deezer;

    @BeforeEach
    void ligar() throws IOException {
        servidor = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        servidor.createContext("/", troca -> {
            pedidos.add(troca.getRequestURI().toString());
            byte[] bytes = corpo.getBytes(StandardCharsets.UTF_8);
            troca.sendResponseHeaders(200, bytes.length);
            troca.getResponseBody().write(bytes);
            troca.close();
        });
        servidor.start();
        deezer = new Deezer("http://localhost:" + servidor.getAddress().getPort(), new JsonMapper());
    }

    @AfterEach
    void desligar() {
        servidor.stop(0);
    }

    @Test
    void juntaRepetidasEGuardaAResposta() {
        corpo = """
                {"data": [{"id": 1, "title": "Canção", "duration": 200, "link": "javascript:x", "artist": {"name": "Banda"}, "album": {"md5_image": "0123456789abcdef0123456789abcdef"}},
                 {"id": 2, "title": "Cancao", "duration": 201, "artist": {"name": "banda"}}, {"id": 3, "title": "", "artist": {"name": "x"}},
                 {"id": 4, "title": "Canção", "duration": 90, "artist": {"name": "Outra"}, "album": {"md5_image": "../x"}}]}""";
        var achadas = deezer.buscar("Canção & cia");
        assertThat(achadas).extracting("id").containsExactly(1L, 4L);
        assertThat(achadas).extracting("capa").containsExactly("0123456789abcdef0123456789abcdef", null);
        assertThat(achadas.getFirst().link()).isEqualTo("https://www.deezer.com/track/1");
        assertThat(deezer.buscar(" CANÇÃO & cia ")).isEqualTo(achadas);
        assertThat(pedidos).containsExactly("/search?limit=15&q=cancao+%26+cia");
    }

    @Test
    void erroNaoFicaGuardado() {
        corpo = "{\"error\": {\"code\": 4}}";
        assertThat(deezer.buscar("abc")).isEmpty();
        corpo = "<html>";
        assertThat(deezer.andamento(9)).isZero();
        corpo = "{\"bpm\": 92.7}";
        assertThat(deezer.andamento(9)).isEqualTo(93);
        servidor.stop(0);
        assertThat(deezer.buscar("abc")).isEmpty();
    }
}
