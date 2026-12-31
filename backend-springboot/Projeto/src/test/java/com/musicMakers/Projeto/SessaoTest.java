package com.musicMakers.Projeto;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.security.GoogleLogin;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SessaoTest extends ApiTest {

    @Autowired
    private Environment ambiente;
    @Autowired
    private UsuarioRepository usuarios;

    record Volta(int status, String corpo, String cookie) {
        String token() {
            return cookie.split(";")[0];
        }
    }

    @Test
    void doCadastroAoLogout() {
        String email = novoEmail();
        cadastrar(email, SENHA);
        assertThat(entrarComCookie(email, SENHA).status()).isEqualTo(403);
        assertThat(entrarComCookie(email, "senha-errada").status()).isEqualTo(401);

        String token = link("VERIFICAR", email);
        assertThat(pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\"}".formatted(token)).status()).isEqualTo(200);
        assertThat(pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\"}".formatted(token)).status()).isEqualTo(400);

        var login = entrarComCookie(email, SENHA);
        assertThat(login.status()).isEqualTo(200);
        assertThat(login.cookie()).contains("HttpOnly", "SameSite=Strict", "Path=/");
        assertThat(login.corpo()).contains(email).doesNotContain(login.token().split("=")[1]);
        assertThat(banco.queryForObject("SELECT count(*) FROM sessao WHERE token_hash = ?", Integer.class, login.token().split("=")[1])).isZero();

        assertThat(pedir("GET", "/sessao", login.token(), null).corpo()).contains(email);
        assertThat(pedir("GET", "/vagas", login.token(), null).status()).isEqualTo(200);
        assertThat(pedir("DELETE", "/sessao", login.token(), null).cookie()).contains("Max-Age=0");
        assertThat(pedir("GET", "/vagas", login.token(), null).status()).isEqualTo(401);
        assertThat(pedir("GET", "/sessao", login.token(), null).status()).isEqualTo(204);
        assertThat(pedir("GET", "/sessao", null, null).status()).isEqualTo(204);
    }

    @Test
    void cadastroNaoRevelaNemAlteraContaExistente() {
        String email = contaVerificada();
        var repetido = cadastrar(email, "senha-do-invasor");
        assertThat(repetido.corpo()).isEqualTo(cadastrar(novoEmail(), SENHA).corpo());
        verify(emailService).enviar(eq("REDEFINIR"), argThat(u -> u != null && u.getEmail().equals(email)), any());
        assertThat(entrarComCookie(email, "senha-do-invasor").status()).isEqualTo(401);
        assertThat(entrarComCookie(email, SENHA).status()).isEqualTo(200);

        String pendente = novoEmail();
        cadastrar(pendente, SENHA);
        cadastrar(pendente, "senha-do-invasor");
        pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\"}".formatted(link("VERIFICAR", pendente)));
        assertThat(entrarComCookie(pendente, "senha-do-invasor").status()).isEqualTo(401);
    }

    @Test
    void novaSenhaEncerraAsSessoes() {
        String email = contaVerificada();
        String sessao = entrarComCookie(email, SENHA).token();
        pedir("POST", "/conta/senha/esqueci", null, "{\"email\": \"%s\"}".formatted(email));
        pedir("POST", "/conta/senha/esqueci", null, "{\"email\": \"%s\"}".formatted(email));
        String token = link("REDEFINIR", email);

        assertThat(pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\"}".formatted(token)).status()).isEqualTo(400);
        var nova = pedir("POST", "/conta/senha/redefinir", null, "{\"token\": \"%s\", \"novaSenha\": \"senha-trocada\"}".formatted(token));
        assertThat(nova.status()).isEqualTo(200);
        assertThat(pedir("GET", "/vagas", nova.token(), null).status()).isEqualTo(200);
        assertThat(pedir("GET", "/vagas", sessao, null).status()).isEqualTo(401);
        assertThat(entrarComCookie(email, "senha-trocada").status()).isEqualTo(200);
    }

    @Test
    void trocarSenhaMantemSoQuemTrocou() {
        String email = contaVerificada();
        String outra = entrarComCookie(email, SENHA).token();
        String minha = entrarComCookie(email, SENHA).token();
        assertThat(pedir("PUT", "/conta/senha", minha, "{\"senhaAtual\": \"errada\", \"novaSenha\": \"senha-trocada\"}").status()).isEqualTo(400);
        var troca = pedir("PUT", "/conta/senha", minha, "{\"senhaAtual\": \"%s\", \"novaSenha\": \"senha-trocada\"}".formatted(SENHA));
        assertThat(troca.status()).isEqualTo(200);
        assertThat(pedir("GET", "/vagas", troca.token(), null).status()).isEqualTo(200);
        assertThat(pedir("GET", "/vagas", outra, null).status()).isEqualTo(401);
        assertThat(pedir("GET", "/vagas", minha, null).status()).isEqualTo(401);
    }

    @Test
    void confirmarSoEntraDiretoNoAparelhoDoCadastro() {
        String email = novoEmail(), outro = novoEmail();
        cadastrar(email, SENHA);
        cadastrar(outro, SENHA);
        var mesmo = pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\", \"email\": \"%s\"}".formatted(link("VERIFICAR", email), email));
        assertThat(mesmo.status()).isEqualTo(200);
        assertThat(pedir("GET", "/sessao", mesmo.token(), null).corpo()).contains(email);

        // Link mandado por outra pessoa não coloca ninguém na conta dela
        var alheio = pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\", \"email\": \"%s\"}".formatted(link("VERIFICAR", outro), email));
        assertThat(alheio.status()).isEqualTo(200);
        assertThat(alheio.cookie()).isEmpty();
        assertThat(alheio.corpo()).contains(outro);
        assertThat(entrarComCookie(outro, SENHA).status()).isEqualTo(200);
    }

    @Test
    void linkVencidoNaoFunciona() {
        String email = novoEmail();
        cadastrar(email, SENHA);
        banco.update("UPDATE link_email SET expira_em = now() - interval '1 day'");
        assertThat(pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\"}".formatted(link("VERIFICAR", email))).status()).isEqualTo(400);
    }

    @Test
    void sessaoRenovaMasTemLimite() {
        String email = contaVerificada();
        String sessao = entrarComCookie(email, SENHA).token();
        assertThat(pedir("GET", "/vagas", sessao, null).cookie()).isEmpty();

        long id = usuarios.findFirstByEmailIgnoreCase(email).orElseThrow().getId();
        banco.update("UPDATE sessao SET criada_em = criada_em - interval '10 days', expira_em = expira_em - interval '10 days' WHERE usuario_id = ?", id);
        assertThat(pedir("GET", "/vagas", sessao, null).cookie()).contains("HttpOnly");
        assertThat(pedir("GET", "/vagas", sessao, null).cookie()).isEmpty();

        banco.update("UPDATE sessao SET criada_em = criada_em - interval '79 days', expira_em = criada_em + interval '11 days' WHERE usuario_id = ?", id);
        assertThat(pedir("GET", "/vagas", sessao, null).cookie()).isEmpty();
        banco.update("UPDATE sessao SET expira_em = now() - interval '1 day' WHERE usuario_id = ?", id);
        assertThat(pedir("GET", "/vagas", sessao, null).status()).isEqualTo(401);
    }

    @Test
    void outroSiteNaoUsaASessao() {
        String sessao = entrarComCookie(contaVerificada(), SENHA).token();
        String json = "{\"idioma\": \"en\"}";
        assertThat(pedir("PUT", "/conta/preferencias", sessao, json, "Sec-Fetch-Site", "same-site").status()).isEqualTo(401);
        assertThat(pedir("PUT", "/conta/preferencias", sessao, json, "Sec-Fetch-Site", "same-origin").status()).isEqualTo(200);
        assertThat(pedir("GET", "/sessao", sessao, null).corpo()).contains("\"idioma\":\"en\"");
        assertThat(pedir("PUT", "/conta/preferencias", sessao, "{\"idioma\": \"rosa\"}").status()).isEqualTo(400);
        assertThat(pedir("PUT", "/conta/preferencias", null, json).status()).isEqualTo(401);
    }

    @Test
    void googleSoEntraEmContaConfirmada() {
        String email = novoEmail();
        cadastrar(email, SENHA);
        when(googleLogin.verificar("dono")).thenReturn(new GoogleLogin.Pessoa(email, "Dono", null));
        assertThat(pedir("POST", "/sessao/google", null, "{\"credential\": \"dono\"}").status()).isEqualTo(403);

        String novo = novoEmail();
        when(googleLogin.verificar("novo")).thenReturn(new GoogleLogin.Pessoa(novo, "Novo", null));
        var entrada = pedir("POST", "/sessao/google", null, "{\"credential\": \"novo\", \"tipoUsuario\": \"GESTOR\"}");
        assertThat(entrada.corpo()).contains("GESTOR");
        assertThat(pedir("GET", "/vagas", entrada.token(), null).status()).isEqualTo(200);
        assertThat(pedir("POST", "/sessao/google", null, "{\"credential\": \"novo\"}").status()).isEqualTo(200);
    }

    @Test
    void contaDoGoogleCriaSenhaEExcluiSemSaberSenha() {
        String email = novoEmail();
        when(googleLogin.verificar("eu")).thenReturn(new GoogleLogin.Pessoa(email.toUpperCase(), "Eu", null));
        when(googleLogin.verificar("outra")).thenReturn(new GoogleLogin.Pessoa(novoEmail(), "Outra", null));
        when(googleLogin.verificar("falsa")).thenThrow(ApiException.naoAutenticado("x"));
        String entrar = "{\"credential\": \"eu\"}";
        String token = pedir("POST", "/sessao/google", null, entrar).token();
        assertThat(pedir("GET", "/sessao", token, null).corpo()).contains("\"senhaPropria\":false");

        String troca = "{\"credential\": %s, \"novaSenha\": \"senha-criada\"}";
        for (String errada : new String[]{"\"outra\"", "\"falsa\"", "null"}) {
            assertThat(pedir("PUT", "/conta/senha", token, troca.formatted(errada)).status()).isEqualTo(400);
        }
        var criada = pedir("PUT", "/conta/senha", token, troca.formatted("\"eu\""));
        assertThat(criada.status()).isEqualTo(200);
        assertThat(pedir("GET", "/sessao", criada.token(), null).corpo()).contains("\"senhaPropria\":true");

        Long id = usuarios.findFirstByEmailIgnoreCase(email).orElseThrow().getId();
        assertThat(pedir("DELETE", "/usuarios/" + id, criada.token(), "{\"credential\": \"outra\"}").status()).isEqualTo(400);
        assertThat(pedir("DELETE", "/usuarios/" + id, criada.token(), entrar).status()).isEqualTo(200);
        assertThat(usuarios.findById(id)).isEmpty();
    }

    @Test
    void fotoDoGoogleVemUmaVezESoParaQuemNaoTem() {
        String email = novoEmail(), entrar = "{\"credential\": \"comfoto\"}";
        when(googleLogin.verificar("comfoto")).thenReturn(new GoogleLogin.Pessoa(email, "Com Foto", "endereco"));
        // Fora do ar ou com outra coisa no lugar da imagem, entra sem foto e tenta na próxima
        when(fotoDoGoogle.baixar("endereco")).thenReturn(Optional.empty(), Optional.of("<html>".getBytes()), Optional.of(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1}));
        assertThat(pedir("POST", "/sessao/google", null, entrar).corpo()).contains("\"foto\":null");
        assertThat(pedir("POST", "/sessao/google", null, entrar).corpo()).contains("\"foto\":null");
        var comFoto = pedir("POST", "/sessao/google", null, entrar);
        assertThat(comFoto.corpo()).doesNotContain("\"foto\":null");
        assertThat(pedir("GET", "/sessao", comFoto.token(), null).corpo()).doesNotContain("\"foto\":null");

        assertThat(pedir("PUT", "/conta/termos", comFoto.token(), null).status()).isEqualTo(200);
        assertThat(pedir("DELETE", "/fotos/minha", comFoto.token(), null).status()).isEqualTo(200);
        assertThat(pedir("POST", "/sessao/google", null, entrar).corpo()).contains("\"foto\":null");
    }

    @Test
    void errosEmIngles() {
        assertThat(pedir("POST", "/sessao", null, "{\"email\": \"x@teste.com\", \"senha\": \"errada\"}", "Accept-Language", "en").corpo()).contains("Wrong email or password.");
        assertThat(pedir("GET", "/vagas", null, null, "Accept-Language", "en").corpo()).contains("Log in again");
        assertThat(pedir("POST", "/conta", null, "{}", "Accept-Language", "en").corpo()).contains("Enter the name.");
    }

    @Test
    void esqueciNaoRevelaCadastro() {
        var existe = pedir("POST", "/conta/senha/esqueci", null, "{\"email\": \"%s\"}".formatted(contaVerificada()));
        String ninguem = novoEmail();
        var naoExiste = pedir("POST", "/conta/senha/esqueci", null, "{\"email\": \"%s\"}".formatted(ninguem));
        assertThat(naoExiste).isEqualTo(existe);
        verify(emailService, never()).enviar(any(), argThat(u -> u != null && u.getEmail().equals(ninguem)), any());
    }

    private String contaVerificada() {
        String email = novoEmail();
        cadastrar(email, SENHA);
        assertThat(pedir("POST", "/conta/verificacao", null, "{\"token\": \"%s\"}".formatted(link("VERIFICAR", email))).status()).isEqualTo(200);
        return email;
    }

    private Volta cadastrar(String email, String senha) {
        var volta = pedir("POST", "/conta", null, "{\"nome\": \"Ana Lima\", \"email\": \"%s\", \"senha\": \"%s\", \"aceitaTermos\": true}".formatted(email, senha));
        assertThat(volta.status()).isEqualTo(200);
        return volta;
    }

    private Volta entrarComCookie(String email, String senha) {
        return pedir("POST", "/sessao", null, "{\"email\": \"%s\", \"senha\": \"%s\"}".formatted(email, senha));
    }

    private String link(String tipo, String email) {
        var link = ArgumentCaptor.forClass(String.class);
        verify(emailService).enviar(eq(tipo), argThat(u -> u != null && u.getEmail().equals(email)), link.capture());
        return link.getValue().split("#token=")[1];
    }

    private static String novoEmail() {
        return UUID.randomUUID() + "@teste.com";
    }

    // Cada chamada usa um IP próprio, para o limite de tentativas não misturar os testes.
    private Volta pedir(String metodo, String caminho, String cookie, String json, String... cabecalhos) {
        var pedido = HttpRequest.newBuilder(URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + "/api" + caminho))
                .header("Content-Type", "application/json")
                .header("CF-Connecting-IP", "203.0.113." + (int) (Math.random() * 254 + 1))
                .method(metodo, json == null ? BodyPublishers.noBody() : BodyPublishers.ofString(json));
        if (cookie != null) pedido.header("Cookie", cookie);
        if (cabecalhos.length > 0) pedido.headers(cabecalhos);
        try {
            var resposta = HttpClient.newHttpClient().send(pedido.build(), BodyHandlers.ofString());
            return new Volta(resposta.statusCode(), resposta.body(), resposta.headers().firstValue("Set-Cookie").orElse(""));
        } catch (IOException | InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
