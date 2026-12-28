package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class PainelTest extends ApiTest {

    @Autowired
    private Environment ambiente;

    @Test
    void gestorVeTudoEMusicoSoOQueFoiLiberado() {
        var gestor = conta("GESTOR");
        assertThat(pronto(gestor)).isFalse();
        long banda = chamar("POST", "/bandas", gestor, """
                {"nome": "Banda Aurora", "cidade": "Canoas", "estado": "RS", "contato": "contato@teste.com"}""").exige(200).id("$.id");
        assertThat(pronto(gestor)).isTrue();
        lancamento(gestor, banda);
        chamar("POST", "/financeiro/banda/" + banda, gestor, """
                {"tipo": "DESPESA", "valor": 500.25}""").exige(200);
        chamar("POST", "/financeiro/banda/" + banda, gestor, """
                {"tipo": "DESPESA", "valor": 99, "status": "PENDENTE"}""").exige(200);
        chamar("POST", "/financeiro/banda/" + banda, gestor, """
                {"tipo": "RECEITA", "valor": 7000, "dataTransacao": "2020-01-10"}""").exige(200);
        musica(gestor, banda);
        vaga(gestor, banda, "");

        var musico = conta("MUSICO");
        long membro = entrarNaBanda(gestor, banda, musico);
        var tudo = chamar("GET", "/painel", gestor, null).exige(200);
        assertThat(tudo.<String>get("$.banda.cidade")).isEqualTo("Canoas");
        assertThat(tudo.<Number>get("$.caixa.entradas").doubleValue()).isEqualTo(1500.50);
        assertThat(tudo.<Number>get("$.caixa.saidas").doubleValue()).isEqualTo(500.25);
        assertThat(tudo.id("$.caixa.pendentes")).isEqualTo(1);
        assertThat(tudo.id("$.repertorio.novas")).isEqualTo(1);
        assertThat(tudo.id("$.membros")).isEqualTo(2);
        assertThat(tudo.<List<?>>get("$.vagas")).hasSize(1);
        assertThat(tudo.id("$.vagas[0].pendentes")).isZero();
        assertThat(tudo.<List<?>>get("$.integrantes")).hasSize(2);

        var nada = chamar("GET", "/painel", musico, null).exige(200);
        assertThat(nada.<Object>get("$.caixa")).isNull();
        assertThat(nada.<Object>get("$.repertorio")).isNull();
        assertThat(nada.<Object>get("$.vagas")).isNull();
        assertThat(nada.<List<?>>get("$.integrantes")).hasSize(2);
        var todos = chamar("GET", "/bandas/" + banda + "/membros", musico, null).exige(200);
        assertThat(todos.<List<?>>get("$")).hasSize(2);
        assertThat(todos.<List<Object>>get("$[*].permissoes")).containsOnlyNulls();
        permitir(gestor, membro, "repertorio");
        var parte = chamar("GET", "/painel", musico, null).exige(200);
        assertThat(parte.<Object>get("$.caixa")).isNull();
        assertThat(parte.id("$.repertorio.novas")).isEqualTo(1);
    }

    @Test
    void musicoFicaProntoComInstrumentoECidade() {
        var musico = conta("MUSICO");
        assertThat(pronto(musico)).isFalse();
        perfilDeGuitarrista(musico);
        assertThat(pronto(musico)).isTrue();
        assertThat(chamar("GET", "/painel", musico, null).exige(200).id("$.candidaturas")).isZero();
        chamar("GET", "/painel", null, null).exige(401);
    }

    @Test
    void siteSaiDoMesmoEndereco() throws Exception {
        for (String pagina : new String[]{"/", "/painel", "/redefinir"}) {
            var resposta = abrir(pagina);
            assertThat(resposta.statusCode()).as(pagina).isEqualTo(200);
            assertThat(resposta.body()).contains("<title>site</title>");
            assertThat(resposta.headers().firstValue("Content-Language")).as(pagina).isEmpty();
            assertThat(resposta.headers().firstValue("Cache-Control")).as(pagina).hasValue("no-cache");
            assertThat(resposta.headers().firstValue("Content-Security-Policy").orElse("")).contains("frame-ancestors 'none'");
        }
        assertThat(abrir("/assets/app.js").headers().firstValue("Cache-Control").orElse("")).contains("immutable");
        assertThat(abrir("/nao-existe.js").statusCode()).isEqualTo(404);
        assertThat(abrir("/application.properties").statusCode()).isEqualTo(404);
        assertThat(abrir("/..%2fapplication.properties").statusCode()).isGreaterThanOrEqualTo(400);
        assertThat(abrir("/api/nao-existe").statusCode()).isEqualTo(401);
    }

    private boolean pronto(Conta conta) {
        return chamar("GET", "/sessao", conta, null).exige(200).get("$.pronto");
    }

    private HttpResponse<String> abrir(String caminho) throws IOException, InterruptedException {
        var uri = URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + caminho);
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(uri).build(), BodyHandlers.ofString());
    }
}
