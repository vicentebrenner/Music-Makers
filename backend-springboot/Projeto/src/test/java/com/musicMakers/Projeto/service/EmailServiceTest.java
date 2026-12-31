package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.entity.Usuario;
import com.musicMakers.Projeto.service.EmailService.Mensagem;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class EmailServiceTest {

    private static final Map<String, String> SHOW = Map.of("banda", "Banda <Teste>", "evento", "Festival de Verão", "dia", "amanhã", "data", "Domingo, 3 de janeiro",
            "horario", "21:00 às 23:00", "local", "Bar do Porto", "extra", "Toda semana até domingo, 31 de janeiro.");

    private static final Map<String, String> FEEDBACK = Map.of("nome", "Lia <Teste>", "nota", "4", "estrelas", "★★★★☆", "comentario", "Gostei da agenda.\nFalta <script>tom por show</script>.");

    private static final Map<String, String> REMARCADO = new HashMap<>(SHOW);

    static {
        REMARCADO.putAll(Map.of("dataAntes", "Sábado, 2 de janeiro", "horarioAntes", "20:00 às 22:00", "extra", ""));
    }

    private final EmailService emails = new EmailService("http://localhost", "chave", "Music Makers <a@b.c>", "https://site.teste", new JsonMapper(), null);

    EmailServiceTest() throws IOException {
    }

    // As prévias ficam em target/emails, para abrir no navegador
    @ParameterizedTest
    @ValueSource(strings = {"VERIFICAR", "REDEFINIR", "EVENTO_NOVO", "EVENTO_MUDOU", "EVENTO_REMARCADO", "EVENTO_CANCELADO", "EVENTO_LEMBRETE", "FEEDBACK"})
    void nenhumaMarcaSobraNosDoisIdiomas(String modelo) throws IOException {
        Files.createDirectories(Path.of("target/emails"));
        for (String idioma : new String[]{"pt-BR", "en"}) {
            boolean daAgenda = modelo.startsWith("EVENTO");
            var pronto = montar(modelo, idioma, modelo.equals("FEEDBACK") ? FEEDBACK : !daAgenda ? Map.of() : modelo.equals("EVENTO_REMARCADO") ? REMARCADO : SHOW);
            String html = (String) pronto.get("html");
            assertThat(html + pronto.get("subject")).doesNotContain("{{", "}}", "null");
            // O link inteiro e o "ignore" só nos de conta; a escolha, só nos da agenda
            assertThat(html.contains("site.teste/configuracoes?emails")).isEqualTo(daAgenda);
            assertThat(html.contains("style=\"word-break:break-all;\"")).isEqualTo(!daAgenda && !modelo.equals("FEEDBACK"));
            Files.writeString(Path.of("target/emails/" + modelo + "-" + idioma + ".html"), html);
        }
    }

    @Test
    void compromissoNovoTemOsDoisBotoesENadaVemComoHtml() {
        String html = (String) montar("EVENTO_NOVO", "pt-BR", SHOW).get("html");
        assertThat(html).contains("https://site.teste/link?resposta=VOU", "https://site.teste/link?resposta=NAO_VOU", "Banda &lt;Teste&gt;").doesNotContain("<Teste>");
    }

    @Test
    void feedbackMostraANotaEOTextoSemVirarHtml() {
        var email = montar("FEEDBACK", "pt-BR", FEEDBACK);
        assertThat((String) email.get("subject")).isEqualTo("Feedback do Music Makers: 4 de 5");
        assertThat((String) email.get("html")).contains("★★★★☆</b><br>Gostei da agenda.\nFalta &lt;script&gt;", "Lia &lt;Teste&gt;").doesNotContain("<script>");
    }

    @Test
    void remarcadoRiscaSoOQueMudou() {
        String html = (String) montar("EVENTO_REMARCADO", "pt-BR", REMARCADO).get("html");
        assertThat(html).contains("2 de janeiro</s><br>", "22:00</s><br>", "?resposta=VOU").containsOnlyOnce("Bar do Porto");
    }

    @Test
    void semLocalNaoFicaLinhaVazia() {
        var dados = new HashMap<>(SHOW);
        dados.put("local", "");
        assertThat((String) montar("EVENTO_MUDOU", "pt-BR", dados).get("html")).contains("23:00</td>");
    }

    private Map<String, Object> montar(String modelo, String idioma, Map<String, String> dados) {
        Usuario usuario = new Usuario();
        usuario.setNome("Ana");
        usuario.setEmail("ana@exemplo.invalid");
        usuario.setIdioma(idioma);
        return emails.montar(new Mensagem(usuario, modelo, "https://site.teste/link", dados));
    }
}
