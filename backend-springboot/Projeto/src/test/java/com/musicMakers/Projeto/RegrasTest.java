package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RegrasTest extends ApiTest {

    @ParameterizedTest
    @ValueSource(strings = {
            """
            {"tipo": "RECEITA", "valor": -5}""",
            """
            {"tipo": "RECEITA", "valor": 0}""",
            """
            {"tipo": "QUALQUER", "valor": 5}""",
            """
            {"tipo": "RECEITA"}""",
            """
            {"valor": 5}"""})
    void lancamentoInvalido(String json) {
        var gestor = conta("GESTOR");
        chamar("POST", "/financeiro/banda/" + banda(gestor), gestor, json).exige(400);
    }

    @Test
    void lancamentoSemCategoriaViraOutros() {
        var gestor = conta("GESTOR");
        assertThat(chamar("POST", "/financeiro/banda/" + banda(gestor), gestor, """
                {"tipo": "RECEITA", "valor": 10}""").exige(200).<String>get("$.categoria")).isEqualTo("Outros");
    }

    @Test
    void partituraNaoAceitaScript() {
        var gestor = conta("GESTOR");
        chamar("POST", "/musicas/banda/" + banda(gestor), gestor, """
                {"nome": "X", "partituraUrl": "javascript:alert(1)"}""").exige(400);
    }

    @Test
    void vagaCriadaPeloSiteAntigo() {
        var gestor = conta("GESTOR");
        chamar("POST", "/vagas/banda/" + banda(gestor), gestor, """
                {"bandaId": 1, "titulo": "Baixista", "funcao": "Baixista", "quantidadeVagas": "2", "nivelExperiencia": "Iniciante",
                 "estado": "", "cidade": "", "descricao": "", "requisitosObrigatorios": "", "status": "ABERTA"}""").exige(200);
    }

    @Test
    void vagaVencidaNaoRecebeCandidatura() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        perfilDeGuitarrista(musico);
        long banda = banda(gestor);
        long vencida = vaga(gestor, banda, ", \"dataLimite\": \"%s\"".formatted(LocalDate.now().minusDays(1)));
        long ultimoDia = vaga(gestor, banda, ", \"dataLimite\": \"%s\"".formatted(LocalDate.now()));

        List<Integer> abertas = chamar("GET", "/vagas", musico, null).exige(200).get("$[*].id");
        assertThat(abertas).contains((int) ultimoDia).doesNotContain((int) vencida);
        String json = "{\"vagaId\": %d}";
        chamar("POST", "/candidaturas", musico, json.formatted(vencida)).exige(409);
        chamar("POST", "/candidaturas", musico, json.formatted(ultimoDia)).exige(200);
        chamar("POST", "/candidaturas", musico, json.formatted(ultimoDia)).exige(409);
        chamar("GET", "/vagas/" + vencida, musico, null).exige(403);
    }

    @Test
    void guitarristaIdealTemCemPorCento() {
        var gestor = conta("GESTOR");
        var ideal = conta("MUSICO");
        perfilDeGuitarrista(ideal);
        var baterista = conta("MUSICO");
        chamar("POST", "/musicos/usuario/" + baterista.id() + "/completo", baterista, """
                {"instrumentosPrincipais": "Bateria", "cidade": "Montenegro", "estado": "RS"}""").exige(200);

        var lista = chamar("GET", "/vagas/" + vaga(gestor, banda(gestor), "") + "/candidatos-compativeis", gestor, null).exige(200);
        List<Integer> percentual = lista.get("$[?(@.perfilMusico.usuarioId == %d)].percentualCompatibilidade".formatted(ideal.id()));
        assertThat(percentual).containsExactly(100);
        assertThat(lista.<List<?>>get("$[?(@.perfilMusico.usuarioId == %d)]".formatted(baterista.id()))).isEmpty();
    }

    @Test
    void conviteRepetidoOuParaQuemJaEstaNaBanda() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        long banda = banda(gestor);
        String json = """
                {"bandaId": %d, "usuarioConvidadoId": %d}""".formatted(banda, musico.id());

        long convite = convidar(gestor, banda, musico);
        chamar("POST", "/convites", gestor, json).exige(409);
        chamar("PUT", "/convites/" + convite + "/aceitar", musico, null).exige(200);
        chamar("PUT", "/convites/" + convite + "/aceitar", musico, null).exige(409);
        chamar("POST", "/convites", gestor, json).exige(409);
    }
}
