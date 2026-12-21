package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class FluxosTest extends ApiTest {

    @Test
    void cadastroELogin() {
        var musico = conta("MUSICO");

        var status = chamar("GET", "/auth/me/status", musico, null).exige(200);

        assertThat(status.<String>get("$.email")).isEqualTo(musico.email());
        assertThat(status.<String>get("$.tipoUsuario")).isEqualTo("MUSICO");
        login(musico.email(), "outra-senha").exige(401);
    }

    @Test
    void trocarSenhaEExcluirConta() {
        var musico = conta("MUSICO");
        chamar("PUT", "/usuarios/" + musico.id() + "/senha", musico, """
                {"senhaAtual": "%s", "novaSenha": "nova-senha-123"}""".formatted(SENHA)).exige(200);
        login(musico.email(), SENHA).exige(401);
        login(musico.email(), "nova-senha-123").exige(200);

        chamar("DELETE", "/usuarios/" + musico.id(), musico, """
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
        var membros = chamar("GET", "/permissoes/banda/" + banda, gestor, null).exige(200);
        assertThat(membros.id("$[0].membroId")).isEqualTo(membro);
        assertThat(membros.<Boolean>get("$[0].permissoes.financeiro")).isTrue();
        assertThat(membros.<Boolean>get("$[0].permissoes.agenda")).isFalse();

        chamar("PUT", "/bandas/" + banda, gestor, """
                {"nome": "Nome Novo"}""").exige(200);
        assertThat(chamar("GET", "/bandas/" + banda, gestor, null).exige(200).<String>get("$.nome")).isEqualTo("Nome Novo");

        chamar("DELETE", "/bandas/membros/" + membro, gestor, null).exige(204);
        assertThat(chamar("GET", "/permissoes/banda/" + banda, gestor, null).<List<?>>get("$")).isEmpty();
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
        chamar("DELETE", "/musicas/" + id, gestor, null).exige(204);
    }

    @Test
    void vagaECandidatura() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        long vaga = vaga(gestor, banda(gestor), "");
        perfilDeGuitarrista(musico);

        assertThat(chamar("GET", "/vagas", musico, null).exige(200).<List<?>>get("$[?(@.id == %d)]".formatted(vaga))).hasSize(1);
        long candidatura = chamar("POST", "/candidaturas", musico, """
                {"vagaId": %d}""".formatted(vaga)).exige(200).id("$.id");
        assertThat(chamar("GET", "/candidaturas/vaga/" + vaga, gestor, null).exige(200).<String>get("$[0].nomeMusico")).isEqualTo("Conta MUSICO");
        chamar("PUT", "/candidaturas/" + candidatura + "/aprovar", gestor, null).exige(200);
        assertThat(chamar("GET", "/candidaturas/minhas", musico, null).exige(200).<String>get("$[0].status")).isEqualTo("APROVADO");

        chamar("PUT", "/vagas/" + vaga, gestor, """
                {"titulo": "Outro título", "bandaId": 1}""").exige(200);
        chamar("DELETE", "/vagas/" + vaga, gestor, null).exige(204);
    }

    @Test
    void perfis() {
        var musico = conta("MUSICO");
        perfilDeGuitarrista(musico);
        assertThat(chamar("GET", "/musicos/usuario/" + musico.id(), musico, null).exige(200).<String>get("$.cidade")).isEqualTo("Montenegro");

        var gestor = conta("GESTOR");
        chamar("POST", "/gestores/usuario/" + gestor.id() + "/completo", gestor, """
                {"nomeProdutora": "Produtora Teste"}""").exige(200);
        assertThat(chamar("GET", "/gestores/usuario/" + gestor.id(), gestor, null).exige(200).<String>get("$.nomeProdutora")).isEqualTo("Produtora Teste");
    }
}
