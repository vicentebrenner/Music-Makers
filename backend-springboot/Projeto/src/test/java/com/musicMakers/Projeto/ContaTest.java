package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;

import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;

class ContaTest extends ApiTest {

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
        chamar("POST", "/conta", null, json).exige(400);
    }

    @Test
    void loginIgnoraMaiusculas() {
        var conta = conta("MUSICO");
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
    void sessaoAusenteOuInvalida() {
        chamar("GET", "/vagas", null, null).exige(401);
        chamarComToken("GET", "/vagas", "inventada", null).exige(401);
        chamarComToken("GET", "/vagas", conta("MUSICO").token() + "x", null).exige(401);
    }

    @Test
    void limiteDeTentativasDeLogin() {
        var conta = conta("MUSICO");
        String certo = "{\"email\": \"%s\", \"senha\": \"%s\"}".formatted(conta.email(), SENHA);
        for (int i = 0; i < 5; i++) chamarDoIp("198.51.100.7", "POST", "/sessao", null, certo.replace(SENHA, "senha-errada")).exige(401);
        chamarDoIp("198.51.100.7", "POST", "/sessao", null, certo).exige(429);
        entrar(conta("MUSICO").email());
    }

    @Test
    void novaSenhaPrecisaDeLinkValido() {
        var conta = conta("MUSICO");
        chamar("POST", "/conta/senha/esqueci", null, "{\"email\": \"%s\"}".formatted(conta.email())).exige(200);
        var link = ArgumentCaptor.forClass(String.class);
        verify(emailService).enviar(eq("REDEFINIR"), argThat(u -> u != null && u.getEmail().equals(conta.email())), link.capture());
        String token = link.getValue().split("token=")[1];
        String json = """
                {"token": "%s", "novaSenha": "%s"}""";

        chamar("POST", "/conta/senha/redefinir", null, json.formatted(token, "curta")).exige(400);
        chamar("POST", "/conta/senha/redefinir", null, json.formatted("inventado", "senha-de-novo")).exige(400);
        chamar("POST", "/conta/senha/redefinir", null, json.formatted(token, "senha-trocada")).exige(200);
        chamar("POST", "/conta/senha/redefinir", null, json.formatted(token, "senha-de-novo")).exige(400);
        login(conta.email(), "senha-trocada").exige(200);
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
    void bandaSemMaisNinguemSaiComAConta() {
        Conta dono = conta("GESTOR"), musico = conta("MUSICO");
        long sozinho = banda(dono), acompanhado = banda(dono);
        long membro = entrarNaBanda(dono, acompanhado, musico);
        String json = """
                {"senha": "%s", "bandas": [%d, %d]}""".formatted(SENHA, sozinho, acompanhado);
        chamar("DELETE", "/usuarios/" + dono.id(), dono, json).exige(409);
        assertThat(quantas(sozinho, acompanhado)).isEqualTo(2);
        chamar("PUT", "/bandas/" + acompanhado + "/dono/" + membro, dono, null).exige(200);
        // Banda de outra pessoa na lista não é tocada
        chamar("DELETE", "/usuarios/" + dono.id(), dono, json).exige(200);
        assertThat(quantas(sozinho)).isZero();
        assertThat(quantas(acompanhado)).isEqualTo(1);
    }

    private long quantas(long... bandas) {
        return LongStream.of(bandas).filter(b -> banco.queryForObject("SELECT count(*) FROM banda WHERE id = ?", Integer.class, b) > 0).count();
    }

    @Test
    void enderecoInexistente() {
        chamar("GET", "/nao-existe", conta("MUSICO"), null).exige(404);
    }
}
