package com.musicMakers.Projeto;

import com.jayway.jsonpath.JsonPath;
import com.musicMakers.Projeto.security.FotoDoGoogle;
import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.service.EmailService;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
abstract class ApiTest {

    static final String SENHA = "senha-de-teste";
    private static final AtomicInteger CONTADOR = new AtomicInteger();
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    @Autowired
    private Environment ambiente;

    @Autowired
    JdbcTemplate banco;

    @MockitoBean
    EmailService emailService;

    @MockitoBean
    GoogleLogin googleLogin;

    @MockitoBean
    FotoDoGoogle fotoDoGoogle;

    record Resposta(int status, String corpo, String token) {
        <T> T get(String caminho) {
            return JsonPath.read(corpo, caminho);
        }

        long id(String caminho) {
            return ((Number) get(caminho)).longValue();
        }

        Resposta exige(int esperado) {
            assertThat(status).as(corpo).isEqualTo(esperado);
            return this;
        }
    }

    record Conta(long id, String email, String token) {
    }

    Resposta chamar(String metodo, String caminho, Conta conta, String json) {
        return chamarComToken(metodo, caminho, conta == null ? null : conta.token(), json);
    }

    // Cada chamada usa um IP próprio, para o limite de tentativas não misturar os testes.
    Resposta chamarComToken(String metodo, String caminho, String token, String json) {
        return chamarDoIp("203.0.113." + ThreadLocalRandom.current().nextInt(1, 255), metodo, caminho, token, json);
    }

    Resposta chamarDoIp(String ip, String metodo, String caminho, String token, String json) {
        var pedido = HttpRequest.newBuilder(URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + "/api" + caminho))
                .header("Content-Type", "application/json")
                .header("CF-Connecting-IP", ip)
                .method(metodo, json == null ? BodyPublishers.noBody() : BodyPublishers.ofString(json));
        if (token != null) pedido.header("Cookie", "sessao=" + token);
        try {
            var resposta = HTTP.send(pedido.build(), BodyHandlers.ofString());
            return new Resposta(resposta.statusCode(), resposta.body(),
                    resposta.headers().firstValue("Set-Cookie").orElse("").replaceFirst("^sessao=([^;]*).*", "$1"));
        } catch (IOException | InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }

    Resposta login(String email, String senha) {
        return chamar("POST", "/sessao", null, """
                {"email": "%s", "senha": "%s"}""".formatted(email, senha));
    }

    Conta conta(String tipo) {
        String email = "conta" + CONTADOR.incrementAndGet() + "@teste.com";
        chamar("POST", "/conta", null, """
                {"nome": "Conta %s", "email": "%s", "senha": "%s", "tipoUsuario": "%s", "aceitaTermos": true}""".formatted(tipo, email, SENHA, tipo)).exige(200);
        confirmarEmail(email);
        return entrar(email);
    }

    void confirmarEmail(String email) {
        banco.update("UPDATE usuario SET email_verificado = true WHERE email = ?", email);
    }

    Conta entrar(String email) {
        var login = login(email, SENHA).exige(200);
        return new Conta(login.id("$.id"), email, login.token());
    }

    long banda(Conta gestor) {
        return chamar("POST", "/bandas", gestor, """
                {"nome": "Banda Teste", "generoMusical": "Rock", "descricao": "Teste"}""").exige(200).id("$.id");
    }

    long convidar(Conta gestor, long banda, Conta musico) {
        return chamar("POST", "/convites", gestor, """
                {"bandaId": %d, "usuarioConvidadoId": %d, "busca": "%s"}""".formatted(banda, musico.id(), musico.email())).exige(200).id("$.id");
    }

    long entrarNaBanda(Conta gestor, long banda, Conta musico) {
        long convite = convidar(gestor, banda, musico);
        return chamar("PUT", "/convites/" + convite + "/aceitar", musico, null).exige(200).id("$.membroId");
    }

    void permitir(Conta gestor, long membro, String modulo) {
        chamar("PUT", "/bandas/membros/" + membro, gestor, """
                {"gestor": false, "permissoes": {"%s": true}}""".formatted(modulo)).exige(200);
    }

    long lancamento(Conta conta, long banda) {
        return chamar("POST", "/financeiro/banda/" + banda, conta, """
                {"tipo": "RECEITA", "descricao": "Cachê", "valor": 1500.50, "categoria": "Show"}""").exige(200).id("$.id");
    }

    long musica(Conta conta, long banda) {
        return chamar("POST", "/musicas/banda/" + banda, conta, """
                {"nome": "Música Teste", "origem": "Autoral"}""").exige(200).id("$.id");
    }

    long vaga(Conta gestor, long banda, String extra) {
        return chamar("POST", "/vagas/banda/" + banda, gestor, """
                {"titulo": "Guitarrista", "instrumento": "Guitarra", "cidade": "Montenegro",
                 "estado": "RS", "nivel": "Intermediário"%s}""".formatted(extra)).exige(200).id("$.id");
    }

    void perfilDeGuitarrista(Conta musico) {
        chamar("POST", "/musicos/usuario/" + musico.id() + "/completo", musico, """
                {"instrumentosPrincipais": "Violão, Guitarra", "cidade": "Montenegro", "estado": "RS", "nivelHabilidade": "Intermediário", "generosMusicais": "Rock e pop", "whatsapp": "(00) 00000-0000"}""").exige(200);
    }
}
