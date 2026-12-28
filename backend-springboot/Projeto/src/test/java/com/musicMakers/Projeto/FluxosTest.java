package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class FluxosTest extends ApiTest {

    @Test
    void cadastroELogin() {
        var musico = conta("MUSICO");

        var status = chamar("GET", "/sessao", musico, null).exige(200);

        assertThat(status.<String>get("$.email")).isEqualTo(musico.email());
        assertThat(status.<String>get("$.tipoUsuario")).isEqualTo("MUSICO");
        login(musico.email(), "outra-senha").exige(401);
    }

    @Test
    void trocarSenhaEExcluirConta() {
        var musico = conta("MUSICO");
        String nova = chamar("PUT", "/conta/senha", musico, """
                {"senhaAtual": "%s", "novaSenha": "nova-senha-123"}""".formatted(SENHA)).exige(200).token();
        login(musico.email(), SENHA).exige(401);
        login(musico.email(), "nova-senha-123").exige(200);

        chamarComToken("DELETE", "/usuarios/" + musico.id(), nova, """
                {"senha": "nova-senha-123"}""").exige(200);
        login(musico.email(), "nova-senha-123").exige(401);
    }

    @Test
    void bandaConviteEPermissoes() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        long banda = banda(gestor);
        convidar(gestor, banda, musico);

        var pendentes = chamar("GET", "/convites/pendentes", musico, null).exige(200);
        assertThat(pendentes.<String>get("$[0].banda.nome")).isEqualTo("Banda Teste");
        assertThat(pendentes.<String>get("$[0].usuarioGestor.nome")).isEqualTo("Conta GESTOR");
        long membro = chamar("PUT", "/convites/" + pendentes.id("$[0].id") + "/aceitar", musico, null).exige(200).id("$.membroId");

        permitir(gestor, membro, "financeiro");
        var membros = chamar("GET", "/bandas/" + banda + "/membros", gestor, null).exige(200);
        assertThat(membros.id("$[1].id")).isEqualTo(membro);
        assertThat(membros.<Boolean>get("$[1].permissoes.financeiro")).isTrue();
        assertThat(membros.<Boolean>get("$[1].permissoes.agenda")).isFalse();

        chamar("PUT", "/bandas/" + banda, gestor, """
                {"nome": "Nome Novo"}""").exige(200);
        assertThat(chamar("GET", "/bandas/" + banda, gestor, null).exige(200).<String>get("$.nome")).isEqualTo("Nome Novo");

        chamar("DELETE", "/bandas/membros/" + membro, gestor, null).exige(204);
        assertThat(chamar("GET", "/bandas/" + banda + "/membros", gestor, null).<List<?>>get("$")).hasSize(1);
        chamar("DELETE", "/bandas/" + banda, gestor, null).exige(204);
    }

    @Test
    void recusarECancelarConvite() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        long banda = banda(gestor);

        chamar("PUT", "/convites/" + convidar(gestor, banda, musico) + "/recusar", musico, null).exige(200);
        long segundo = convidar(gestor, banda, musico);
        assertThat(chamar("GET", "/convites/enviados/" + banda, gestor, null).exige(200).<String>get("$[1].usuarioConvidado.nome"))
                .isEqualTo("Conta MUSICO");
        chamar("DELETE", "/convites/" + segundo, gestor, null).exige(200);
        assertThat(chamar("GET", "/convites/pendentes", musico, null).<List<?>>get("$")).isEmpty();
    }

    @Test
    void financeiro() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        long id = lancamento(gestor, banda);

        chamar("PUT", "/financeiro/" + id, gestor, """
                {"tipo": "DESPESA", "valor": 200}""").exige(200);
        var lista = chamar("GET", "/financeiro/banda/" + banda, gestor, null).exige(200);
        assertThat(lista.<String>get("$[0].tipo")).isEqualTo("DESPESA");
        assertThat(lista.<Number>get("$[0].valor").doubleValue()).isEqualTo(200);
        assertThat(lista.<String>get("$[0].status")).isEqualTo("PAGO");
        assertThat(lista.<String>get("$[0].dataTransacao")).matches("\\d{4}-\\d{2}-\\d{2}");

        chamar("DELETE", "/financeiro/" + id, gestor, null).exige(204);
        assertThat(chamar("GET", "/financeiro/banda/" + banda, gestor, null).<List<?>>get("$")).isEmpty();
    }

    @Test
    void repertorio() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        long id = musica(gestor, banda);

        chamar("PUT", "/musicas/" + id, gestor, """
                {"status": "PRONTA"}""").exige(200);
        assertThat(chamar("GET", "/musicas/banda/" + banda, gestor, null).exige(200).<String>get("$[0].status")).isEqualTo("PRONTA");

        chamar("PUT", "/musicas/" + id, gestor, "{\"letra\": \"G   D\\nOi, mar\"}").exige(200);
        chamar("PUT", "/musicas/" + id, gestor, "{\"tom\": \"G\"}").exige(200);
        assertThat(chamar("GET", "/musicas/banda/" + banda, gestor, null).<String>get("$[0].letra")).isEqualTo("G   D\nOi, mar");
        chamar("PUT", "/musicas/" + id, gestor, "{\"letra\": \"" + "a".repeat(20001) + "\"}").exige(400);
        chamar("PUT", "/musicas/" + id, gestor, "{\"letra\": \"\"}").exige(200);
        assertThat(chamar("GET", "/musicas/banda/" + banda, gestor, null).<Object>get("$[0].letra")).isNull();
        chamar("DELETE", "/musicas/" + id, gestor, null).exige(204);
    }

    @Test
    void perfis() {
        var musico = conta("MUSICO");
        perfilDeGuitarrista(musico);
        assertThat(chamar("GET", "/musicos/usuario/" + musico.id(), musico, null).exige(200).<String>get("$.cidade")).isEqualTo("Montenegro");

        chamar("PUT", "/conta/preferencias", musico, "{\"nome\": \" Ana Souza \"}").exige(200);
        assertThat(chamar("GET", "/sessao", musico, null).exige(200).<String>get("$.nome")).isEqualTo("Ana Souza");
        chamar("PUT", "/conta/preferencias", musico, "{\"nome\": \"  \"}").exige(400);
        chamar("PUT", "/conta/preferencias", musico, "{\"palcoEscondido\": \"TOM,LETRA,RELOGIO\"}").exige(200);
        assertThat(chamar("GET", "/sessao", musico, null).<String>get("$.palcoEscondido")).isEqualTo("TOM,LETRA,RELOGIO");
        chamar("PUT", "/conta/preferencias", musico, "{\"palcoEscondido\": \"\"}").exige(200);
        chamar("PUT", "/conta/preferencias", musico, "{\"emailsDesligados\": \"NOVO,LEMBRETE\"}").exige(200);
        assertThat(chamar("GET", "/sessao", musico, null).<String>get("$.emailsDesligados")).isEqualTo("NOVO,LEMBRETE");
        chamar("PUT", "/conta/preferencias", musico, "{\"emailsDesligados\": \"VERIFICAR\"}").exige(400);
        chamar("PUT", "/conta/preferencias", musico, "{\"palcoEscondido\": \"TOM,OUTRO\"}").exige(400);
    }

    @Test
    void notificacaoNoAparelho() {
        var musico = conta("MUSICO");
        var outro = conta("MUSICO");
        assertThat(chamar("GET", "/push/chave", musico, null).exige(200).<String>get("$.chave")).hasSize(87);
        String endereco = "https://fcm.googleapis.com/fcm/send/teste-" + musico.id();
        String json = """
                {"endpoint": "%s", "keys": {"p256dh": "BJ6bQ0bsHuKSj6ZVEHDBz5xiCp9OoGM5dfnuL8E16xQe4BoK1rrr8FnhPtlFHdRzdW9pmjLTk8hQvBRwmn1ywAs", "auth": "AAAAAAAAAAAAAAAAAAAAAA"}}""";

        chamar("POST", "/push", musico, json.formatted("https://169.254.169.254/latest")).exige(400);
        chamar("POST", "/push", musico, json.formatted(endereco).replace("AAAAAAAAAAAAAAAAAAAAAA", "curta")).exige(400);
        chamar("POST", "/push", null, json.formatted(endereco)).exige(401);
        chamar("POST", "/push", musico, json.formatted(endereco)).exige(200);
        assertThat(banco.queryForObject("SELECT usuario_id FROM inscricao_push WHERE endereco = ?", Long.class, endereco)).isEqualTo(musico.id());

        chamar("DELETE", "/push?endpoint=" + endereco, outro, null).exige(200);
        assertThat(banco.queryForObject("SELECT count(*) FROM inscricao_push WHERE endereco = ?", Integer.class, endereco)).isOne();
        chamar("DELETE", "/push?endpoint=" + endereco, musico, null).exige(200);
        assertThat(banco.queryForObject("SELECT count(*) FROM inscricao_push WHERE endereco = ?", Integer.class, endereco)).isZero();
    }

    @Test
    void demonstracaoSoOlha() {
        var entrada = chamar("POST", "/sessao/demonstracao", null, null).exige(200);
        assertThat(entrada.<Boolean>get("$.demonstracao")).isTrue();
        String demo = entrada.token();
        long banda = chamarComToken("GET", "/bandas", demo, null).exige(200).id("$[0].banda.id");
        assertThat(chamarComToken("GET", "/musicas/banda/" + banda, demo, null).exige(200).<List<?>>get("$")).hasSize(8);
        assertThat(chamarComToken("GET", "/eventos/banda/" + banda + "?de=" + LocalDate.now().minusDays(10) + "&ate=" + LocalDate.now().plusDays(20), demo, null)
                .exige(200).<List<?>>get("$.eventos")).hasSize(5);

        chamarComToken("POST", "/bandas", demo, "{\"nome\": \"Outra\"}").exige(403);
        chamarComToken("DELETE", "/musicas/" + chamarComToken("GET", "/musicas/banda/" + banda, demo, null).id("$[0].id"), demo, null).exige(403);
        chamarComToken("PUT", "/conta/preferencias", demo, "{\"idioma\": \"en\"}").exige(403);

        // Quem entra sem conta não procura pessoas nem vê o contato delas
        var pessoa = conta("MUSICO");
        chamar("POST", "/musicos/usuario/" + pessoa.id() + "/completo", pessoa, """
                {"username": "pessoa%d", "publico": true, "mostraWhatsapp": true, "whatsapp": "(00) 00000-0000"}""".formatted(pessoa.id())).exige(200);
        assertThat(chamarComToken("GET", "/usuarios/buscar?nome=Conta", demo, null).exige(200).<List<?>>get("$")).isEmpty();
        assertThat(chamarComToken("GET", "/publico/musicos/pessoa" + pessoa.id(), demo, null).exige(200).<Object>get("$.whatsapp")).isNull();
        chamarComToken("DELETE", "/sessao", demo, null).exige(200);

        var gestor = conta("GESTOR");
        banda(gestor);
        assertThat(chamar("GET", "/usuarios/buscar?nome=Rafael", gestor, null).exige(200).corpo()).doesNotContain("Rafael Lima");
        assertThat(chamar("GET", "/sessao", gestor, null).exige(200).<Boolean>get("$.demonstracao")).isFalse();
    }
}
