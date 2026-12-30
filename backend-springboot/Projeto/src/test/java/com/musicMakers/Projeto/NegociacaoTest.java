package com.musicMakers.Projeto;

import com.musicMakers.Projeto.service.NegociacaoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class NegociacaoTest extends ApiTest {

    @Autowired
    private NegociacaoService negociacoes;

    private Conta gestor;
    private long banda;
    private final LocalDate dia = LocalDate.now().plusDays(40);

    @BeforeEach
    void preparar() {
        gestor = conta("GESTOR");
        banda = banda(gestor);
    }

    private long criar(String titulo, String extra) {
        chamar("POST", "/negociacoes/banda/" + banda, gestor, "{\"titulo\": \"%s\", \"telefone\": \"(00) 00000-0000\"%s}".formatted(titulo, extra)).exige(201);
        return banco.queryForObject("SELECT max(id) FROM negociacao WHERE banda_id = ?", Long.class, banda);
    }

    private void mover(long id, String etapa, String extra, int status) {
        chamar("PUT", "/negociacoes/" + id + "/etapa", gestor, "{\"etapa\": \"%s\"%s}".formatted(etapa, extra)).exige(status);
    }

    private List<String> avisos(Conta conta) {
        return chamar("GET", "/avisos", conta, null).exige(200).get("$.avisos[*].tipo");
    }

    @Test
    void soQuemNegociaVe() {
        long id = criar("Bar do Porto", "");
        Conta musico = conta("MUSICO"), estranho = conta("GESTOR");
        long membro = entrarNaBanda(gestor, banda, musico);
        for (Conta fora : List.of(musico, estranho)) {
            chamar("GET", "/negociacoes/banda/" + banda, fora, null).exige(403);
            chamar("GET", "/negociacoes/" + id + "/etapas", fora, null).exige(403);
            chamar("PUT", "/negociacoes/" + id, fora, "{\"titulo\": \"Outro\"}").exige(403);
            chamar("PUT", "/negociacoes/" + id + "/etapa", fora, "{\"etapa\": \"FECHADO\"}").exige(403);
            chamar("DELETE", "/negociacoes/" + id, fora, null).exige(403);
        }
        permitir(gestor, membro, "negociacoes");
        assertThat(chamar("GET", "/negociacoes/banda/" + banda, musico, null).exige(200).<String>get("$[0].titulo")).isEqualTo("Bar do Porto");
        // Negociar não dá a agenda nem o financeiro
        chamar("POST", "/negociacoes/" + id + "/show", musico, "{\"inicio\": \"%sT21:00\", \"fim\": \"%sT23:00\"}".formatted(dia, dia)).exige(403);
    }

    @Test
    void doContatoAoShowNaAgenda() {
        long id = criar("Festa", ", \"dia\": \"%s\", \"valor\": 2000".formatted(dia));
        mover(id, "PERDIDA", "", 400);
        mover(id, "PERDIDA", ", \"motivo\": \"PRECO\"", 200);
        mover(id, "FECHADO", "", 200);
        String show = "{\"inicio\": \"%sT21:00\", \"fim\": \"%sT23:00\", \"lancar\": true, \"sinal\": %s}";
        chamar("POST", "/negociacoes/" + id + "/show", gestor, show.formatted(dia, dia, "2000")).exige(400);
        long evento = chamar("POST", "/negociacoes/" + id + "/show", gestor, show.formatted(dia, dia, "500")).exige(201).id("$.eventoId");
        chamar("POST", "/negociacoes/" + id + "/show", gestor, show.formatted(dia, dia, "500")).exige(409);

        var lista = chamar("GET", "/negociacoes/banda/" + banda, gestor, null).exige(200);
        assertThat(lista.id("$[0].eventoId")).isEqualTo(evento);
        assertThat(lista.<Boolean>get("$[0].ocupada")).isFalse();
        assertThat(lista.<String>get("$[0].fechouEm")).isNotNull();
        assertThat(lista.<String>get("$[0].motivo")).isNull();
        List<String> passagens = chamar("GET", "/negociacoes/" + id + "/etapas", gestor, null).exige(200).get("$[*].etapa");
        assertThat(passagens).containsExactly("FECHADO", "PERDIDA", "CONTATO");
        assertThat(banco.queryForList("SELECT valor::int FROM financeiro WHERE evento_id = ? AND status = 'PENDENTE' ORDER BY id", Integer.class, evento)).containsExactly(500, 1500);
        // O telefone do contratante não vai para o histórico
        assertThat(banco.queryForObject("SELECT string_agg(mudancas::text, '') FROM historico WHERE banda_id = ?", String.class, banda)).doesNotContain("00000-0000");
    }

    @Test
    void avisaDataOcupada() {
        long primeira = criar("Casamento", ", \"dia\": \"%s\"".formatted(dia));
        long segunda = criar("Formatura", ", \"dia\": \"%s\"".formatted(dia));
        assertThat(ocupadas()).isEmpty();
        mover(primeira, "RESERVADA", "", 200);
        assertThat(ocupadas()).containsExactly((int) segunda);
        chamar("POST", "/eventos/banda/" + banda, gestor, "{\"tipo\": \"ENSAIO\", \"inicio\": \"%sT19:00\", \"fim\": \"%sT21:00\"}".formatted(dia, dia)).exige(201);
        assertThat(ocupadas()).containsExactlyInAnyOrder((int) primeira, (int) segunda);
    }

    private List<Integer> ocupadas() {
        return chamar("GET", "/negociacoes/banda/" + banda, gestor, null).exige(200).get("$[?(@.ocupada == true)].id");
    }

    @Test
    void lembraDoProximoPassoEDoCartaoParadoUmaVez() {
        Conta musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        long passo = criar("Bar", ", \"proximoPasso\": \"Ligar\", \"proximoEm\": \"%s\"".formatted(LocalDate.now())), parado = criar("Clube", "");
        criar("Novo", "");
        banco.update("UPDATE negociacao SET mudou_em = now() - interval '8 days' WHERE id = ?", parado);
        int antes = avisos(musico).size();
        // Antes das 9h ninguém é avisado
        boolean hora = java.time.LocalTime.now(java.time.ZoneId.of("America/Sao_Paulo")).getHour() >= 9;
        negociacoes.lembrar();
        negociacoes.lembrar();
        List<String> doGestor = avisos(gestor).stream().filter(t -> t.startsWith("NEGOCIACAO")).toList();
        if (hora) assertThat(doGestor).containsExactlyInAnyOrder("NEGOCIACAO_PASSO", "NEGOCIACAO_PARADA");
        else assertThat(doGestor).isEmpty();
        assertThat(avisos(musico)).hasSize(antes);
        // Excluir leva junto o aviso que abriria o cartão, e só ele
        chamar("DELETE", "/negociacoes/" + passo, gestor, null).exige(204);
        List<String> restantes = avisos(gestor).stream().filter(t -> t.startsWith("NEGOCIACAO")).toList();
        assertThat(restantes).isEqualTo(hora ? List.of("NEGOCIACAO_PARADA") : List.of());
    }

    @Test
    void temLimiteESaiComABanda() {
        banco.update("INSERT INTO negociacao (banda_id, titulo, etapa, mudou_em) SELECT ?, 'a', 'CONTATO', now() FROM generate_series(1, 299)", banda);
        long id = criar("A última", "");
        chamar("POST", "/negociacoes/banda/" + banda, gestor, "{\"titulo\": \"Mais uma\"}").exige(409);
        chamar("DELETE", "/negociacoes/" + id, gestor, null).exige(204);
        chamar("DELETE", "/bandas/" + banda, gestor, null).exige(204);
        assertThat(banco.queryForObject("SELECT count(*) FROM negociacao WHERE banda_id = ?", Long.class, banda)).isZero();
    }
}
