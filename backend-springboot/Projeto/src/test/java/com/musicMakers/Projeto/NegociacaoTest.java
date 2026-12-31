package com.musicMakers.Projeto;

import com.musicMakers.Projeto.service.NegociacaoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;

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
        String show = "{\"inicio\": \"%sT21:00\", \"fim\": \"%sT23:00\", \"lancar\": true, \"sinal\": %s, \"local\": \"Clube Harmonia\"}";
        chamar("POST", "/negociacoes/" + id + "/show", gestor, show.formatted(dia, dia, "2000")).exige(400);
        long evento = chamar("POST", "/negociacoes/" + id + "/show", gestor, show.formatted(dia, dia, "500")).exige(201).id("$.eventoId");
        chamar("POST", "/negociacoes/" + id + "/show", gestor, show.formatted(dia, dia, "500")).exige(409);

        assertThat(banco.queryForObject("SELECT local FROM evento WHERE id = ?", String.class, evento)).isEqualTo("Clube Harmonia");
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

    // Festa de R$ 2.000, com R$ 500 de sinal, já na agenda
    private long show(long negociacao) {
        return chamar("POST", "/negociacoes/" + negociacao + "/show", gestor, "{\"inicio\": \"%sT21:00\", \"fim\": \"%sT23:00\", \"lancar\": true, \"sinal\": 500}".formatted(dia, dia)).exige(201).id("$.eventoId");
    }

    private List<String> lancamentos() {
        return banco.queryForList("SELECT valor::int || ' ' || status || ' ' || data_transacao FROM financeiro WHERE banda_id = ? ORDER BY id", String.class, banda);
    }

    private String negociacao(long id) {
        return banco.queryForObject("SELECT concat_ws(' ', etapa, motivo, dia, evento_id) FROM negociacao WHERE id = ?", String.class, id);
    }

    @Test
    void doisPedidosJuntosCriamUmShowSo() {
        long id = criar("Festa", ", \"dia\": \"%s\", \"valor\": 2000".formatted(dia));
        String show = "{\"inicio\": \"%sT21:00\", \"fim\": \"%sT23:00\", \"lancar\": true}".formatted(dia, dia);
        var pedidos = Stream.of(1, 2, 3, 4).map(i -> CompletableFuture.supplyAsync(() -> chamar("POST", "/negociacoes/" + id + "/show", gestor, show).status())).toList();
        assertThat(pedidos.stream().map(CompletableFuture::join)).containsExactlyInAnyOrder(201, 409, 409, 409);
        assertThat(banco.queryForObject("SELECT count(*) FROM evento WHERE banda_id = ?", Long.class, banda)).isEqualTo(1);
        assertThat(lancamentos()).hasSize(1);
    }

    @Test
    void cancelarOShowCancelaOQueEstavaPendente() {
        long id = criar("Festa", ", \"dia\": \"%s\", \"valor\": 2000".formatted(dia)), evento = show(id);
        chamar("PUT", "/eventos/" + evento + "/cache", gestor, "{\"partes\": [{\"usuarioId\": %d, \"valor\": 300}]}".formatted(gestor.id())).exige(200);
        // O sinal já entrou: esse dinheiro existe e fica
        banco.update("UPDATE financeiro SET status = 'PAGO' WHERE evento_id = ? AND valor = 500", evento);
        var pendencias = chamar("GET", "/eventos/" + evento + "/pendencias", gestor, null).exige(200);
        assertThat(pendencias.<Number>get("$.aReceber").intValue()).isEqualTo(1500);
        assertThat(pendencias.<Number>get("$.aPagar").intValue()).isEqualTo(300);
        assertThat(pendencias.<Boolean>get("$.negociacao")).isTrue();

        chamar("DELETE", "/eventos/" + evento + "?avisar=false&cancelar=true", gestor, null).exige(204);
        assertThat(lancamentos()).hasSize(1).first().asString().startsWith("500 PAGO");
        assertThat(negociacao(id)).isEqualTo("PERDIDA OUTRO " + dia);
        assertThat(chamar("GET", "/negociacoes/" + id + "/etapas", gestor, null).exige(200).<List<String>>get("$[*].etapa")).startsWith("PERDIDA", "FECHADO");
    }

    @Test
    void excluirSemCancelarMantemODinheiro() {
        long id = criar("Festa", ", \"dia\": \"%s\", \"valor\": 2000".formatted(dia)), evento = show(id);
        chamar("DELETE", "/eventos/" + evento + "?avisar=false", gestor, null).exige(204);
        assertThat(lancamentos()).hasSize(2);
        assertThat(negociacao(id)).isEqualTo("FECHADO " + dia);
    }

    // Quem só cuida da agenda não vê nem apaga o dinheiro e a negociação
    @Test
    void cancelarRespeitaOAcessoDeCadaUm() {
        long id = criar("Festa", ", \"dia\": \"%s\", \"valor\": 2000".formatted(dia)), evento = show(id);
        Conta musico = conta("MUSICO"), estranho = conta("GESTOR");
        long membro = entrarNaBanda(gestor, banda, musico);
        chamar("GET", "/eventos/" + evento + "/pendencias", musico, null).exige(403);
        chamar("GET", "/eventos/" + evento + "/pendencias", estranho, null).exige(403);
        chamar("DELETE", "/eventos/" + evento + "?avisar=false&cancelar=true", musico, null).exige(403);
        permitir(gestor, membro, "agenda");
        var pendencias = chamar("GET", "/eventos/" + evento + "/pendencias", musico, null).exige(200);
        assertThat(pendencias.<Number>get("$.aReceber").intValue()).isZero();
        assertThat(pendencias.<Boolean>get("$.negociacao")).isFalse();
        chamar("DELETE", "/eventos/" + evento + "?avisar=false&cancelar=true", musico, null).exige(204);
        assertThat(lancamentos()).hasSize(2);
        assertThat(negociacao(id)).isEqualTo("FECHADO " + dia);
    }

    @Test
    void remarcarOShowLevaODinheiroEANegociacao() {
        long id = criar("Festa", ", \"dia\": \"%s\", \"valor\": 2000".formatted(dia)), evento = show(id);
        // Um pendente em outro dia foi combinado à parte e não acompanha
        String sinal = lancamentos().getFirst();
        LocalDate novo = dia.plusDays(25);
        String corpo = "{\"tipo\": \"SHOW\", \"titulo\": \"Festa\", \"inicio\": \"%sT%s\", \"fim\": \"%sT23:30\"}";
        chamar("PUT", "/eventos/" + evento, gestor, corpo.formatted(dia, "20:00", dia)).exige(200);
        assertThat(lancamentos()).containsExactly(sinal, "1500 PENDENTE " + dia);
        chamar("PUT", "/eventos/" + evento, gestor, corpo.formatted(novo, "20:00", novo)).exige(200);
        assertThat(lancamentos()).containsExactly(sinal, "1500 PENDENTE " + novo);
        assertThat(negociacao(id)).isEqualTo("FECHADO " + novo + " " + evento);
        // O que já entrou fica no dia em que entrou
        banco.update("UPDATE financeiro SET status = 'PAGO' WHERE evento_id = ?", evento);
        chamar("PUT", "/eventos/" + evento, gestor, corpo.formatted(dia, "20:00", dia)).exige(200);
        assertThat(lancamentos().getLast()).isEqualTo("1500 PAGO " + novo);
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
