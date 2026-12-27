package com.musicMakers.Projeto;

import com.jayway.jsonpath.JsonPath;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.security.TokenAleatorio;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.concurrent.ThreadLocalRandom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

class AdminTest extends ApiTest {

    private static final String CAMINHO = "/endereco-de-admin-somente-nos-testes";

    @Autowired
    private Environment ambiente;

    @BeforeEach
    void contasDoGoogle() {
        when(googleLogin.verificar("dona")).thenReturn(new GoogleLogin.Pessoa("dona@teste.com", "Dona"));
        when(googleLogin.verificar("dono")).thenReturn(new GoogleLogin.Pessoa("Dono@Teste.com", "Dono"));
        when(googleLogin.verificar("estranho")).thenReturn(new GoogleLogin.Pessoa("estranho@teste.com", "Estranho"));
        when(googleLogin.verificar("falsa")).thenThrow(ApiException.naoAutenticado("Não foi possível entrar com o Google."));
    }

    @Test
    void soOEnderecoSecretoMostraAPagina() {
        var pagina = pedir("GET", CAMINHO, null, null);
        assertThat(pagina.body()).contains("<title>admin</title>");
        assertThat(pagina.headers().firstValue("Cache-Control")).hasValue("no-store");
        assertThat(pagina.headers().firstValue("X-Robots-Tag")).hasValue("noindex");
        for (String outro : new String[]{"/admin", CAMINHO + "x", CAMINHO + "/", CAMINHO.toUpperCase()}) {
            assertThat(pedir("GET", outro, null, null).body()).as(outro).contains("<title>site</title>");
        }
        assertThat(pedir("GET", "/admin.html", null, null).statusCode()).isEqualTo(404);
    }

    @Test
    void entraVeOsRegistrosESai() {
        for (String conta : new String[]{"dona", "dono"}) {
            var entrada = entrarComo(conta);
            assertThat(entrada.body()).isEqualTo("{\"email\":\"" + conta + "@teste.com\"}");
            assertThat(entrada.headers().firstValue("Set-Cookie").orElseThrow()).contains("HttpOnly", "SameSite=Strict", "Max-Age=28800");
            String cookie = cookie(entrada);

            assertThat(pedir("GET", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(200);
            assertThat(pedir("GET", CAMINHO + "/api/registros", cookie, null).body()).contains("ENTROU", conta + "@teste.com");
            assertThat(pedir("DELETE", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(200);
            assertThat(pedir("GET", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(204);
            assertThat(pedir("GET", CAMINHO + "/api/registros", cookie, null).statusCode()).isEqualTo(401);
        }
    }

    @Test
    void maisNinguemEntra() {
        var recusada = entrarComo("estranho");
        assertThat(recusada.statusCode()).isEqualTo(403);
        assertThat(recusada.headers().firstValue("Set-Cookie")).isEmpty();
        assertThat(entrarComo("falsa").statusCode()).isEqualTo(401);

        // Conta normal do app, mesmo de gestor, não abre a área de admin, e a de admin não abre o app
        assertThat(pedir("GET", CAMINHO + "/api/registros", null, null).statusCode()).isEqualTo(401);
        assertThat(pedir("GET", CAMINHO + "/api/registros", "sessao=" + conta("GESTOR").token(), null).statusCode()).isEqualTo(401);
        String cookie = cookie(entrarComo("dona"));
        assertThat(pedir("GET", "/api/bandas", cookie.replace("admin=", "sessao="), null).statusCode()).isEqualTo(401);

        var registros = pedir("GET", CAMINHO + "/api/registros", cookie, null).body();
        assertThat(registros).contains("RECUSADO").doesNotContain("estranho");
    }

    @Test
    void sessaoVenceEQuemSaiDaListaPerdeOAcesso() {
        String vencida = cookie(entrarComo("dona"));
        banco.update("UPDATE admin_sessao SET expira_em = now() - interval '1 second' WHERE token_hash = ?", hash(vencida));
        assertThat(pedir("GET", CAMINHO + "/api/registros", vencida, null).statusCode()).isEqualTo(401);

        String removida = cookie(entrarComo("dona"));
        banco.update("UPDATE admin_sessao SET email = 'antigo@teste.com' WHERE token_hash = ?", hash(removida));
        assertThat(pedir("GET", CAMINHO + "/api/registros", removida, null).statusCode()).isEqualTo(401);
    }

    @Test
    void mostraQuemUsaSemAbrirOConteudoDasBandas() {
        String cookie = cookie(entrarComo("dona"));
        var antes = pedir("GET", CAMINHO + "/api/resumo", cookie, null).body();
        Conta gestora = conta("GESTOR");
        Conta musico = conta("MUSICO");
        long banda = banda(gestora);
        entrarNaBanda(gestora, banda, musico);
        chamar("POST", "/musicas/banda/" + banda, gestora, "{\"nome\": \"Música Secreta\", \"status\": \"NOVA\"}").exige(200);
        for (int i = 0; i < 2; i++) chamar("POST", "/conta/acesso", gestora, "{\"celular\": true, \"instalado\": true}").exige(200);
        chamar("POST", "/conta/acesso", gestora, "{\"celular\": false, \"instalado\": false}").exige(200);
        banco.update("UPDATE usuario SET data_cadastro = now() - interval '20 days' WHERE id = ?", gestora.id());

        String resumo = pedir("GET", CAMINHO + "/api/resumo", cookie, null).body();
        assertThat(mais(antes, resumo, "contas")).isEqualTo(2);
        assertThat(mais(antes, resumo, "bandas")).isEqualTo(1);
        assertThat(mais(antes, resumo, "ativosHoje")).isEqualTo(1);
        assertThat(mais(antes, resumo, "ativos30")).isEqualTo(1);
        assertThat(mais(antes, resumo, "novas7")).isEqualTo(1);
        assertThat(mais(antes, resumo, "novas30")).isEqualTo(2);
        assertThat(mais(antes, resumo, "antigas")).isEqualTo(1);
        assertThat(mais(antes, resumo, "voltaram")).isEqualTo(1);
        assertThat(JsonPath.<Integer>read(resumo, "$.dias.length()")).isEqualTo(30);

        String achada = pedir("GET", CAMINHO + "/api/usuarios?busca=" + gestora.email().toUpperCase(), cookie, null).body();
        assertThat(JsonPath.<Integer>read(achada, "$.itens.length()")).isEqualTo(1);
        assertThat(achada).contains("\"celular\":true", "\"computador\":true", "\"instalado\":true", "Banda Teste").doesNotContain("senha");
        assertThat(pedir("GET", CAMINHO + "/api/usuarios?busca=" + musico.email(), cookie, null).body()).contains("\"ultimoAcesso\":null");

        String bandas = pedir("GET", CAMINHO + "/api/bandas", cookie, null).body();
        assertThat(JsonPath.<Integer>read(bandas, "$.itens[0].musicas")).isEqualTo(1);
        assertThat(JsonPath.<Integer>read(bandas, "$.itens[0].integrantes")).isEqualTo(2);
        assertThat(bandas).doesNotContain("Música Secreta");
        assertThat(pedir("GET", CAMINHO + "/api/uso", cookie, null).body()).contains("REPERTORIO").doesNotContain("Música Secreta");
        assertThat(chamar("GET", "/conta/dados", gestora, null).corpo()).contains("\"acessos\"");
    }

    @Test
    void demonstracaoFicaForaDasListasMasContaAsEntradas() {
        String cookie = cookie(entrarComo("dona"));
        var antes = pedir("GET", CAMINHO + "/api/resumo", cookie, null).body();
        chamar("POST", "/sessao/demonstracao", null, null).exige(200);
        assertThat(mais(antes, pedir("GET", CAMINHO + "/api/resumo", cookie, null).body(), "demonstracao30")).isEqualTo(1);
        assertThat(pedir("GET", CAMINHO + "/api/usuarios?busca=musicmakers.invalid", cookie, null).body()).contains("\"itens\":[]");
    }

    @Test
    void nenhumDadoSaiSemSessao() {
        for (String dado : new String[]{"resumo", "usuarios", "bandas", "uso", "registros", "%75suarios"}) {
            assertThat(pedir("GET", CAMINHO + "/api/" + dado, null, null).statusCode()).as(dado).isEqualTo(401);
        }
    }

    private static int mais(String antes, String depois, String campo) {
        return JsonPath.<Integer>read(depois, "$." + campo) - JsonPath.<Integer>read(antes, "$." + campo);
    }

    @Test
    void outroSiteNaoEncerraASessao() {
        String cookie = cookie(entrarComo("dona"));
        pedir("DELETE", CAMINHO + "/api/sessao", cookie, null, "Sec-Fetch-Site", "same-site");
        assertThat(pedir("GET", CAMINHO + "/api/sessao", cookie, null).statusCode()).isEqualTo(200);
    }

    @Test
    void limitaAsTentativas() {
        for (int i = 0; i < 5; i++) assertThat(entrarComo("estranho", "198.51.100.7").statusCode()).isEqualTo(403);
        assertThat(entrarComo("dona", "198.51.100.7").statusCode()).isEqualTo(429);
    }

    private HttpResponse<String> entrarComo(String credencial) {
        return entrarComo(credencial, "198.18." + ThreadLocalRandom.current().nextInt(256) + "." + ThreadLocalRandom.current().nextInt(256));
    }

    private HttpResponse<String> entrarComo(String credencial, String ip) {
        return pedir("POST", CAMINHO + "/api/sessao", null, "{\"credential\": \"" + credencial + "\"}", "CF-Connecting-IP", ip);
    }

    private static String cookie(HttpResponse<String> entrada) {
        return entrada.headers().firstValue("Set-Cookie").orElseThrow().split(";")[0];
    }

    private static String hash(String cookie) {
        return TokenAleatorio.hash(cookie.replace("admin=", ""));
    }

    private HttpResponse<String> pedir(String metodo, String caminho, String cookie, String json, String... cabecalhos) {
        var pedido = HttpRequest.newBuilder(URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + caminho))
                .header("Content-Type", "application/json")
                .method(metodo, json == null ? BodyPublishers.noBody() : BodyPublishers.ofString(json));
        if (cookie != null) pedido.header("Cookie", cookie);
        if (cabecalhos.length > 0) pedido.headers(cabecalhos);
        try (var http = HttpClient.newHttpClient()) {
            return http.send(pedido.build(), BodyHandlers.ofString());
        } catch (IOException | InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
