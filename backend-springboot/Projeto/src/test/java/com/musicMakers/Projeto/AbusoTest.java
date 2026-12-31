package com.musicMakers.Projeto;

import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.LimiteTentativas;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class AbusoTest extends ApiTest {

    @Test
    void recusaCorpoGigante() {
        chamar("POST", "/sessao", null, "{\"email\": \"a@teste.com\", \"senha\": \"x\", \"lixo\": \"%s\"}".formatted("a".repeat(1_000_000))).exige(400);
    }

    @Test
    void umIpNaoGastaOsEmailsDoDia() {
        String json = "{\"email\": \"alguem%d@teste.com\"}";
        for (int i = 0; i < 25; i++) chamarDoIp("198.51.100.20", "POST", "/conta/senha/esqueci", null, json.formatted(i)).exige(200);

        // O teto do dia não cabe no limite por minuto, então vai direto na conta
        var limite = new LimiteTentativas();
        for (int i = 0; i < 30; i++) limite.registrarEmail("alguem" + i + "@teste.com", "198.51.100.22");
        assertThatThrownBy(() -> limite.registrarEmail("outro@teste.com", "198.51.100.22")).isInstanceOf(ApiException.class);
        for (int i = 0; i < 10; i++) limite.registrarEmail("mesmo@teste.com", "198.51.100.23");
        assertThatThrownBy(() -> limite.registrarEmail("mesmo@teste.com", "198.51.100.23")).isInstanceOf(ApiException.class);
        limite.registrarEmail("outro@teste.com", "198.51.100.23");
    }

    @Test
    void recusaSenhaComumOuIgualAoEmail() {
        String json = "{\"nome\": \"A\", \"email\": \"marina.souza@teste.com\", \"senha\": \"%s\"}";
        for (String senha : List.of("12345678", "Senha123", "aaaaaaaa", "12121212", "marina.souza", "Marina.Souza@teste.com")) {
            assertThat(chamar("POST", "/conta", null, json.formatted(senha)).status()).as(senha).isEqualTo(400);
        }
        var conta = conta("MUSICO");
        chamar("PUT", "/conta/senha", conta, "{\"senhaAtual\": \"%s\", \"novaSenha\": \"%s\"}".formatted(SENHA, conta.email())).exige(400);
    }

    @Test
    void nomeQueNaoApareceERecusado() {
        var gestor = conta("GESTOR");
        for (String nome : List.of("\\u200B", "\\u3164", " \\u2060\\uFEFF ", "\\u2800")) {
            assertThat(chamar("POST", "/bandas", gestor, "{\"nome\": \"%s\"}".formatted(nome)).status()).as(nome).isEqualTo(400);
        }
        // Emoji de família usa um caractere invisível no meio, e continua valendo
        String familia = "👨\u200D👩\u200D👧 Família";
        var banda = chamar("POST", "/bandas", gestor, "{\"nome\": \"%s\"}".formatted(familia)).exige(200);
        assertThat(banda.<String>get("$.nome")).isEqualTo(familia);
        assertThat(banda.corpo()).doesNotContain("hibernateLazyInitializer", "publica");
        assertThat(chamar("GET", "/bandas/" + banda.id("$.id"), gestor, null).exige(200).corpo()).doesNotContain("hibernateLazyInitializer").contains("\"publica\":false");
        chamar("PUT", "/bandas/" + banda.id("$.id"), gestor, "{\"nome\": \"\\u200B\"}").exige(400);
    }

    // Quem tem IPv6 troca de endereço à vontade dentro da própria faixa.
    @Test
    void limiteValeParaAFaixaDeIpv6() {
        String errado = "{\"email\": \"ipv6@teste.com\", \"senha\": \"errada\"}";
        for (int i = 1; i <= 5; i++) chamarDoIp("2001:db8:1:2::" + i, "POST", "/sessao", null, errado).exige(401);
        chamarDoIp("2001:db8:1:2:a:b:c:d", "POST", "/sessao", null, errado).exige(429);
        chamarDoIp("2001:db8:1:3::1", "POST", "/sessao", null, errado).exige(401);
    }

    // Com acento cada letra ocupa dois bytes, e a senha guardada só vai até 72.
    @Test
    void senhaLongaComAcentoNaoDerrubaOCadastro() {
        chamar("POST", "/conta", null, """
                {"nome": "A", "email": "acento@teste.com", "senha": "%s"}""".formatted("á".repeat(40))).exige(400);
    }

    @Test
    void trocarSenhaTiraAsNotificacoesDosAparelhos() {
        var conta = conta("MUSICO");
        banco.update("INSERT INTO inscricao_push (usuario_id, endereco, chave, segredo) VALUES (?, ?, 'c', 's')", conta.id(), "https://exemplo/" + conta.id());
        chamar("PUT", "/conta/senha", conta, """
                {"senhaAtual": "%s", "novaSenha": "nova-senha-123"}""".formatted(SENHA)).exige(200);
        assertThat(banco.queryForObject("SELECT count(*) FROM inscricao_push WHERE usuario_id = ?", Integer.class, conta.id())).isZero();
    }

    @Test
    void enderecoDeNotificacaoEstranho() {
        chamar("POST", "/push", conta("MUSICO"), """
                {"endpoint": "não é endereço", "keys": {"p256dh": "a", "auth": "a"}}""").exige(400);
    }
}
