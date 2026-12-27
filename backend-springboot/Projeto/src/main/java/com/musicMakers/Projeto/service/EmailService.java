package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Usuario;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.HtmlUtils;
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

    private static final int POR_LOTE = 100;

    // Os dados completam as marcas {{assim}} dos textos e já chegam no idioma da pessoa.
    public record Mensagem(Usuario usuario, String modelo, String link, Map<String, String> dados) {
    }

    private record Texto(String assunto, String titulo, String texto, String botao, String rodape) {
    }

    private final RestClient resend;
    private final JdbcTemplate banco;
    private final String remetente;
    private final String modelo;
    private final Map<String, Map<String, Texto>> textos;

    public EmailService(@Value("${resend.url}") String url, @Value("${resend.api-key}") String apiKey,
                        @Value("${resend.from-email}") String remetente, ObjectMapper json, JdbcTemplate banco) throws IOException {
        var http = new SimpleClientHttpRequestFactory();
        http.setConnectTimeout(Duration.ofSeconds(5));
        http.setReadTimeout(Duration.ofSeconds(10));
        this.resend = RestClient.builder()
                .baseUrl(url)
                .requestFactory(http)
                .defaultHeaders(h -> h.setBearerAuth(apiKey))
                .build();
        this.banco = banco;
        this.remetente = remetente;
        this.modelo = ler("emails/modelo.html");
        this.textos = json.readValue(ler("emails/textos.json"), new TypeReference<>() {
        });
    }

    public void enviar(String modelo, Usuario usuario, String link) {
        enviar(List.of(new Mensagem(usuario, modelo, link, Map.of())));
    }

    // Em segundo plano: o tempo de resposta não pode revelar se o e-mail tem cadastro.
    public void enviar(List<Mensagem> mensagens) {
        var corpos = mensagens.stream().map(this::montar).toList();
        CompletableFuture.runAsync(() -> {
            for (int i = 0; i < corpos.size(); i += POR_LOTE) {
                var lote = corpos.subList(i, Math.min(i + POR_LOTE, corpos.size()));
                try {
                    resend.post().uri("/emails/batch").contentType(MediaType.APPLICATION_JSON).body(lote).retrieve().toBodilessEntity();
                    contar(lote.size(), 0);
                } catch (RestClientException e) {
                    contar(0, lote.size());
                    log.error("Falha ao enviar {} e-mail(s)", corpos.size(), e);
                }
            }
        });
    }

    private void contar(int enviados, int falhas) {
        banco.update("""
                INSERT INTO email_dia AS e (dia, enviados, falhas) VALUES (?, ?, ?)
                ON CONFLICT (dia) DO UPDATE SET enviados = e.enviados + EXCLUDED.enviados, falhas = e.falhas + EXCLUDED.falhas""", AcessoService.hoje(), enviados, falhas);
    }

    private Map<String, Object> montar(Mensagem mensagem) {
        Usuario usuario = mensagem.usuario();
        String idioma = "en".equals(usuario.getIdioma()) ? "en" : "pt-BR";
        Texto texto = textos.get(idioma).get(mensagem.modelo());
        String assunto = texto.assunto();
        // Só letras: o nome é livre e não pode levar endereço de site para a caixa de outra pessoa.
        String nome = usuario.getNome().trim().split("\\s+")[0].replaceAll("[^\\p{L}'-]", "").replace("'", "&#39;");
        String html = modelo
                .replace("{{idioma}}", idioma)
                .replace("{{titulo}}", texto.titulo())
                .replace("{{texto}}", texto.texto())
                .replace("{{botao}}", texto.botao())
                .replace("{{rodape}}", texto.rodape())
                .replace("{{nome}}", nome)
                .replace("{{link}}", mensagem.link());
        for (var dado : mensagem.dados().entrySet()) {
            String marca = "{{" + dado.getKey() + "}}";
            assunto = assunto.replace(marca, dado.getValue());
            html = html.replace(marca, HtmlUtils.htmlEscape(dado.getValue()));
        }
        return Map.of("from", remetente, "to", List.of(usuario.getEmail()), "subject", assunto, "html", html);
    }

    private static String ler(String arquivo) throws IOException {
        return new ClassPathResource(arquivo).getContentAsString(StandardCharsets.UTF_8);
    }
}
