package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class AbusoTest extends ApiTest {

    @Test
    void recusaCorpoGigante() {
        chamar("POST", "/sessao", null, "{\"email\": \"a@teste.com\", \"senha\": \"x\", \"lixo\": \"%s\"}".formatted("a".repeat(1_000_000))).exige(400);
    }

    @Test
    void umIpNaoGastaOsEmailsDoDia() {
        String json = "{\"email\": \"alguem%d@teste.com\"}";
        for (int i = 0; i < 20; i++) chamarDoIp("198.51.100.20", "POST", "/conta/senha/esqueci", null, json.formatted(i)).exige(200);
        chamarDoIp("198.51.100.20", "POST", "/conta/senha/esqueci", null, json.formatted(20)).exige(429);
        chamarDoIp("198.51.100.21", "POST", "/conta/senha/esqueci", null, json.formatted(20)).exige(200);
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
