package com.musicMakers.Projeto;

import com.musicMakers.Projeto.service.EmailService.Mensagem;
import com.musicMakers.Projeto.service.FeedbackService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class FeedbackTest extends ApiTest {

    @Autowired
    private FeedbackService feedbacks;

    @BeforeEach
    void limpa() {
        banco.update("DELETE FROM feedback");
    }

    private Resposta enviar(Conta conta, int nota, String texto) {
        return chamar("POST", "/feedback", conta, "{\"nota\": %d, \"texto\": \"%s\"}".formatted(nota, texto));
    }

    @Test
    void saoDoisEm24HorasEDepoisLiberaDeNovo() {
        Conta conta = conta("GESTOR");
        banda(conta);
        enviar(conta, 5, " Muito bom ").exige(200);
        enviar(conta, 5, "Muito bom").exige(200);
        assertThat(chamar("GET", "/feedback", conta, null).<Integer>get("$.restam")).as("repetido não conta").isEqualTo(1);
        enviar(conta, 1, "").exige(200);
        enviar(conta, 3, "terceiro").exige(429);
        assertThat(chamar("GET", "/feedback", conta, null).<Integer>get("$.restam")).isZero();
        enviar(conta("MUSICO"), 3, "outra conta").exige(200);

        var recebidos = feedbacks.recebidos();
        assertThat(recebidos.total()).isEqualTo(3);
        assertThat(recebidos.media()).isEqualByComparingTo("3.0");
        assertThat(recebidos.itens().getLast()).satisfies(f -> {
            assertThat(f.texto()).isEqualTo("Muito bom");
            assertThat(f.email()).isEqualTo(conta.email());
            assertThat(f.bandas()).isEqualTo("Banda Teste");
        });
        assertThat(chamar("GET", "/conta/dados", conta, null).corpo()).contains("\"feedbacks\"", "Muito bom");

        banco.update("UPDATE feedback SET criado_em = now() - interval '23 hours' WHERE usuario_id = ?", conta.id());
        enviar(conta, 3, "terceiro").exige(429);
        banco.update("UPDATE feedback SET criado_em = now() - interval '25 hours' WHERE usuario_id = ?", conta.id());
        enviar(conta, 3, "terceiro").exige(200);
    }

    @Test
    void pedidosJuntosNaoPassamDoLimite() {
        Conta conta = conta("MUSICO");
        var respostas = IntStream.range(0, 8).mapToObj(i -> CompletableFuture.supplyAsync(() -> enviar(conta, 1, "junto " + i).status())).toList();
        assertThat(respostas.stream().map(CompletableFuture::join).filter(s -> s == 200)).hasSize(2);
        assertThat(feedbacks.recebidos().total()).isEqualTo(2);
    }

    @Test
    void recusaNotaForaTextoLongoESemConta() {
        Conta conta = conta("MUSICO");
        enviar(conta, 6, "").exige(400);
        enviar(conta, 0, "").exige(400);
        enviar(conta, 5, "a".repeat(1001)).exige(400);
        chamar("POST", "/feedback", conta, "{\"texto\": \"sem nota\"}").exige(400);
        enviar(null, 5, "").exige(401);
        chamar("GET", "/feedback", null, null).exige(401);
        assertThat(feedbacks.recebidos().media()).isNull();
    }

    @Test
    @SuppressWarnings("unchecked")
    void avisaOsAdminsPorEmailAteOTetoDoDia() {
        for (int i = 0; i < 6; i++) {
            Conta conta = conta("MUSICO");
            enviar(conta, 4, "um").exige(200);
            enviar(conta, 4, "dois").exige(200);
        }
        ArgumentCaptor<List<Mensagem>> enviados = ArgumentCaptor.forClass(List.class);
        verify(emailService, times(10)).enviar(enviados.capture());
        assertThat(enviados.getValue()).extracting(m -> m.usuario().getEmail().toLowerCase()).containsExactlyInAnyOrder("dona@teste.com", "dono@teste.com");
        assertThat(enviados.getValue().getFirst().dados()).containsEntry("estrelas", "★★★★☆");
        assertThat(feedbacks.recebidos().total()).isEqualTo(12);
    }

    @Test
    void convidaSoQuemJaUsouENaoInsiste() {
        Conta conta = conta("MUSICO");
        assertThat(convida(conta)).isFalse();
        for (int i = 0; i < 5; i++) banco.update("INSERT INTO acesso VALUES (?, current_date - ?, true, false)", conta.id(), i);
        assertThat(convida(conta)).isTrue();
        chamar("PUT", "/feedback/depois", conta, null).exige(200);
        assertThat(convida(conta)).isFalse();
        banco.update("UPDATE usuario SET feedback_adiado_em = now() - interval '91 days' WHERE id = ?", conta.id());
        assertThat(convida(conta)).isTrue();
        enviar(conta, 5, "").exige(200);
        assertThat(convida(conta)).isFalse();
    }

    private boolean convida(Conta conta) {
        return chamar("GET", "/feedback", conta, null).exige(200).get("$.convida");
    }
}
