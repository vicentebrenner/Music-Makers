package com.musicMakers.Projeto;

import com.musicMakers.Projeto.security.GoogleLogin;
import com.musicMakers.Projeto.service.TokenService;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ContaTest extends ApiTest {

    @Autowired
    private TokenService tokenService;

    @ParameterizedTest
    @ValueSource(strings = {
            """
            {"nome": "A", "email": "sem-arroba", "senha": "senha-de-teste"}""",
            """
            {"nome": "A", "email": "curta@teste.com", "senha": "1234567"}""",
            """
            {"nome": " ", "email": "sem-nome@teste.com", "senha": "senha-de-teste"}""",
            """
            {"nome": "A", "email": "sem-senha@teste.com"}""",
            """
            {"nome": "A", "email": "admin@teste.com", "senha": "senha-de-teste", "tipoUsuario": "ADMIN"}""",
            "{"})
    void cadastroInvalido(String json) {
        chamar("POST", "/auth/register", null, json).exige(400);
    }

    @Test
    void emailRepetidoIgnoraMaiusculas() {
        var conta = conta("MUSICO");
        chamar("POST", "/auth/register", null, """
                {"nome": "A", "email": "%s", "senha": "%s"}""".formatted(conta.email().toUpperCase(), SENHA)).exige(409);
        login(conta.email().toUpperCase(), SENHA).exige(200);
    }

    @Test
    void contaNaoViraAdmin() {
        var conta = conta("MUSICO");
        chamar("PUT", "/usuarios/" + conta.id() + "/tipo", conta, """
                {"tipoUsuario": "ADMIN"}""").exige(400);
        chamar("PUT", "/usuarios/" + conta.id() + "/tipo", conta, """
                {"tipoUsuario": "GESTOR"}""").exige(200);
    }

    @Test
    void tokenAusenteInvalidoOuVencido() {
        var conta = conta("MUSICO");
        var chave = (SecretKey) ReflectionTestUtils.getField(tokenService, "chave");
        String vencido = Jwts.builder().claim("id", conta.id()).expiration(Date.from(Instant.now().minusSeconds(1))).signWith(chave).compact();

        chamar("GET", "/vagas", null, null).exige(401);
        chamar("GET", "/auth/me/status", null, null).exige(401);
        chamarComToken("GET", "/vagas", "abc.def.ghi", null).exige(401);
        chamarComToken("GET", "/vagas", vencido, null).exige(401);
        chamarComToken("GET", "/vagas", conta.token() + "x", null).exige(401);
    }

    @Test
    void limiteDeTentativasDeLogin() {
        var conta = conta("MUSICO");
        for (int i = 0; i < 5; i++) login(conta.email(), "senha-errada").exige(401);
        login(conta.email(), "senha-errada").exige(429);
        login(conta.email(), SENHA).exige(429);
        entrar(conta("MUSICO").email());
    }

    @Test
    void recuperarSenha() {
        var conta = conta("MUSICO");
        String existe = pedirLink(conta.email());
        assertThat(pedirLink("ninguem@teste.com")).isEqualTo(existe);
        verify(emailService, never()).enviar(any(), argThat(u -> u != null && u.getEmail().equals("ninguem@teste.com")), any());

        var link = ArgumentCaptor.forClass(String.class);
        verify(emailService).enviar(eq("REDEFINIR"), argThat(u -> u != null && u.getEmail().equals(conta.email())), link.capture());
        String json = """
                {"token": "%s", "novaSenha": "%s"}""";
        String token = link.getValue().split("token=")[1];

        chamar("POST", "/auth/reset-password", null, json.formatted(token, "curta")).exige(400);
        chamar("POST", "/auth/reset-password", null, json.formatted(token, "senha-trocada")).exige(200);
        chamar("POST", "/auth/reset-password", null, json.formatted(token, "senha-de-novo")).exige(400);
        chamar("POST", "/auth/reset-password", null, json.formatted("inventado", "senha-de-novo")).exige(400);
        login(conta.email(), "senha-trocada").exige(200);
    }

    @Test
    void cadastroComGoogle() {
        when(googleLogin.verificar("credencial")).thenReturn(new GoogleLogin.Pessoa("google@teste.com", "Pessoa Google"));
        String json = """
                {"credential": "credencial"}""";

        var primeira = chamar("POST", "/auth/google", null, json).exige(200);
        assertThat(primeira.<String>get("$.role")).isEqualTo("MUSICO");
        assertThat(chamar("POST", "/auth/google", null, json).exige(200).id("$.id")).isEqualTo(primeira.id("$.id"));
    }

    @Test
    void unicoGestorNaoExcluiContaComBanda() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        String json = """
                {"senha": "%s"}""".formatted(SENHA);
        chamar("DELETE", "/usuarios/" + gestor.id(), gestor, json).exige(409);
        chamar("DELETE", "/bandas/" + banda, gestor, null).exige(204);
        chamar("DELETE", "/usuarios/" + gestor.id(), gestor, json).exige(200);
        chamar("GET", "/vagas", gestor, null).exige(401);
    }

    @Test
    void enderecoInexistente() {
        chamar("GET", "/nao-existe", conta("MUSICO"), null).exige(404);
    }

    private String pedirLink(String email) {
        return chamar("POST", "/auth/forgot-password", null, """
                {"email": "%s"}""".formatted(email)).exige(200).corpo();
    }
}
