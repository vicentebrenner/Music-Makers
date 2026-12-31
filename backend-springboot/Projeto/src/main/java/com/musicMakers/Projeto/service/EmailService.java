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
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Service
public class EmailService {

    private static final int POR_LOTE = 100;

    // Os dados completam as marcas {{assim}} dos textos e já chegam no idioma da pessoa.
    public record Mensagem(Usuario usuario, String modelo, String link, Map<String, String> dados) {
    }

    private record Texto(String assunto, String titulo, String texto, LinkedHashMap<String, String> botoes) {
    }

    // As classes trocam as cores no tema escuro (modelo.html)
    private static final String QUADRO = """
            <tr><td style="padding:0 28px 24px;"><table role="presentation" width="100%%" cellpadding="0" cellspacing="0"><tr>
              <td class="quadro suave" align="center" style="padding:18px 20px;background-color:#f3f4f6;border-radius:10px;font-size:16px;line-height:1.6;white-space:pre-line;color:#575c66;">%s</td>
            </tr></table></td></tr>""";
    private static final String BOTAO = """
            <td width="%d%%" style="%s"><a class="%s" href="%s" style="display:block;background-color:%s;color:%s;font-size:16px;font-weight:700;line-height:20px;text-align:center;text-decoration:none;padding:15px 12px;border-radius:10px;">%s</a></td>""";
    private static final String RESERVA = """
            <tr><td class="suave" align="center" style="padding:0 28px 32px;color:#575c66;font-size:13px;line-height:1.55;">%s<br><span style="word-break:break-all;">%s</span><br><br>%s</td></tr>""";
    private static final String ESCOLHER = """
             &nbsp;·&nbsp; <a class="suave" href="%s/configuracoes?emails" style="color:#575c66;white-space:nowrap;">%s</a>""";

    private final RestClient resend;
    private final JdbcTemplate banco;
    private final String remetente;
    private final String site;
    private final String modelo;
    private final Map<String, Map<String, Texto>> textos;

    public EmailService(@Value("${resend.url}") String url, @Value("${resend.api-key}") String apiKey,
                        @Value("${resend.from-email}") String remetente, @Value("${app.frontend-url}") String site, ObjectMapper json, JdbcTemplate banco) throws IOException {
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
        this.site = site;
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

    Map<String, Object> montar(Mensagem mensagem) {
        Usuario usuario = mensagem.usuario();
        boolean ingles = "en".equals(usuario.getIdioma());
        String idioma = ingles ? "en" : "pt-BR";
        Texto texto = textos.get(idioma).get(mensagem.modelo());
        boolean comQuadro = !mensagem.dados().isEmpty();
        String assunto = texto.assunto();
        String html = modelo
                .replace("{{idioma}}", idioma)
                .replace("{{titulo}}", texto.titulo())
                .replace("{{texto}}", texto.texto())
                .replace("{{quadro}}", comQuadro ? quadro(mensagem.dados()) : "")
                .replace("{{botoes}}", botoes(texto.botoes(), mensagem.link()))
                .replace("{{reserva}}", comQuadro ? "" : RESERVA.formatted(
                        ingles ? "Button not working? Copy this link:" : "O botão não abriu? Copie este link:", mensagem.link(),
                        ingles ? "Wasn't you? Ignore this email." : "Não foi você? Ignore este e-mail."))
                .replace("{{ano}}", String.valueOf(Year.now().getValue()))
                .replace("{{privacidade}}", ingles ? "Privacy" : "Privacidade")
                .replace("{{escolher}}", mensagem.modelo().startsWith("EVENTO") ? ESCOLHER.formatted(site, ingles ? "Choose emails" : "Escolher e-mails") : "")
                .replace("{{site}}", site);
        for (var dado : mensagem.dados().entrySet()) {
            String marca = "{{" + dado.getKey() + "}}";
            assunto = assunto.replace(marca, dado.getValue());
            html = html.replace(marca, HtmlUtils.htmlEscape(dado.getValue()));
        }
        return Map.of("from", remetente, "to", List.of(usuario.getEmail()), "subject", assunto, "html", html);
    }

    // Uma linha para cada dado que veio, com o valor de antes riscado em cima. Vazio, como um show sem local, não ganha linha
    private static String quadro(Map<String, String> dados) {
        return QUADRO.formatted(Stream.of("estrelas", "comentario", "data", "horario", "local").filter(dados::containsKey).flatMap(d -> Stream.of(
                dados.containsKey(d + "Antes") ? "<s>{{" + d + "Antes}}</s>" : "",
                dados.get(d).isBlank() ? "" : d.equals("estrelas") || d.equals("data") || dados.containsKey(d + "Antes") ? "<b class=\"forte\" style=\"color:#14161a;\">{{" + d + "}}</b>" : "{{" + d + "}}"))
                .filter(linha -> !linha.isEmpty()).collect(Collectors.joining("<br>")));
    }

    // Os textos dizem o fim do endereço de cada botão. O primeiro leva a cor do tema
    private static String botoes(Map<String, String> botoes, String link) {
        var html = new StringBuilder();
        botoes.forEach((fim, nome) -> html.append(html.isEmpty()
                ? BOTAO.formatted(100 / botoes.size(), "", "botao", link + fim, "#1f4e8c", "#ffffff", nome)
                : BOTAO.formatted(100 / botoes.size(), "padding-left:8px;", "botao2", link + fim, "#f3f4f6", "#14161a", nome)));
        return html.toString();
    }

    private static String ler(String arquivo) throws IOException {
        return new ClassPathResource(arquivo).getContentAsString(StandardCharsets.UTF_8);
    }
}
