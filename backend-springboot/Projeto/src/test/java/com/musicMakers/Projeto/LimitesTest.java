package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.function.IntFunction;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(OutputCaptureExtension.class)
class LimitesTest extends ApiTest {

    private static final String ERRADA = "{\"email\": \"%s\", \"senha\": \"errada\"}";

    // Todos ao mesmo tempo, para cair na fresta entre conferir e gravar
    private List<Integer> juntos(int quantos, IntFunction<Resposta> pedido) {
        var threads = IntStream.range(0, quantos).mapToObj(i -> CompletableFuture.supplyAsync(() -> pedido.apply(i).status(),
                Executors.newVirtualThreadPerTaskExecutor())).toList();
        return threads.stream().map(CompletableFuture::join).toList();
    }

    @Test
    void conviteSoParaQuemSeConsegueVer() {
        var gestor = conta("GESTOR");
        var outroGestor = conta("GESTOR");
        long banda = banda(gestor);
        String json = "{\"bandaId\": %d, \"usuarioConvidadoId\": %d%s}";
        String chute = chamar("POST", "/convites", gestor, json.formatted(banda, outroGestor.id(), "")).exige(404).corpo();
        assertThat(chamar("POST", "/convites", gestor, json.formatted(banda, 999_999, "")).exige(404).corpo()).isEqualTo(chute);
        chamar("POST", "/convites", gestor, json.formatted(banda, outroGestor.id(), ", \"busca\": \"%\"")).exige(404);
        chamar("POST", "/convites", gestor, json.formatted(banda, outroGestor.id(), ", \"busca\": \"Conta\"")).exige(404);
        chamar("POST", "/convites", gestor, json.formatted(banda, outroGestor.id(), ", \"busca\": \"" + outroGestor.email() + "\"")).exige(200);

        var guitarrista = conta("MUSICO");
        perfilDeGuitarrista(guitarrista);
        long vaga = vaga(gestor, banda, "");
        long vagaDeOutro = vaga(outroGestor, banda(outroGestor), "");
        chamar("POST", "/convites", gestor, json.formatted(banda, guitarrista.id(), ", \"vagaId\": " + vagaDeOutro)).exige(404);
        chamar("POST", "/convites", gestor, json.formatted(banda, guitarrista.id(), ", \"vagaId\": " + vaga)).exige(200);
    }

    @Test
    void trintaConvitesPorDia() {
        var gestor = conta("GESTOR");
        String json = "{\"bandaId\": %d, \"usuarioConvidadoId\": 999999}".formatted(banda(gestor));
        for (int i = 0; i < 30; i++) chamar("POST", "/convites", gestor, json).exige(404);
        chamar("POST", "/convites", gestor, json).exige(429);
    }

    @Test
    void convitesJuntosViramUm() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        long banda = banda(gestor);
        String json = "{\"bandaId\": %d, \"usuarioConvidadoId\": %d, \"busca\": \"%s\"}".formatted(banda, musico.id(), musico.email());
        assertThat(juntos(8, i -> chamar("POST", "/convites", gestor, json))).containsOnlyOnce(200).containsOnly(200, 409);
        // Os repetidos de antes da correção saem quando a pessoa entra
        banco.update("INSERT INTO convite_banda (banda_id, usuario_gestor_id, usuario_convidado_id, status) SELECT banda_id, usuario_gestor_id, usuario_convidado_id, status FROM convite_banda WHERE banda_id = ?", banda);
        long convite = chamar("GET", "/convites/pendentes", musico, null).id("$[0].id");
        chamar("PUT", "/convites/" + convite + "/aceitar", musico, null).exige(200);
        assertThat(chamar("GET", "/convites/pendentes", musico, null).corpo()).isEqualTo("[]");
    }

    @Test
    void senhasErradasJuntasNaoPassamDoLimite() {
        var conta = conta("MUSICO");
        assertThat(juntos(30, i -> chamarDoIp("198.51.100.60", "POST", "/sessao", null, ERRADA.formatted(conta.email()))).stream().filter(s -> s == 401)).hasSize(5);
    }

    @Test
    void trocarDeIpNaoZeraOsErrosDaConta() {
        var conta = conta("MUSICO");
        for (int i = 0; i < 50; i++) chamarDoIp("198.51.101." + i, "POST", "/sessao", null, ERRADA.formatted(conta.email())).exige(401);
        chamarDoIp("198.51.101.99", "POST", "/sessao", null, ERRADA.formatted(conta.email())).exige(429);
        assertThat(chamar("GET", "/avisos", conta, null).status()).isEqualTo(200);
    }

    @Test
    void entrarCertoNaoGastaTentativa() {
        var conta = conta("MUSICO");
        for (int i = 0; i < 8; i++) chamarDoIp("198.51.100.61", "POST", "/sessao", null, "{\"email\": \"%s\", \"senha\": \"%s\"}".formatted(conta.email(), SENHA)).exige(200);
    }

    @Test
    void agendaNaoGastaOsEmailsDeTodos() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        for (int i = 0; i < 2; i++) entrarNaBanda(gestor, banda, conta("MUSICO"));
        String evento = "{\"tipo\": \"ENSAIO\", \"inicio\": \"%1$sT19:00:00\", \"fim\": \"%1$sT21:00:00\", \"avisar\": true}".formatted(LocalDate.now().plusDays(9));
        clearInvocations(emailService);
        for (int i = 0; i < 20; i++) chamar("POST", "/eventos/banda/" + banda, gestor, evento).exige(201);
        verify(emailService, times(15)).enviar(anyList());

        // Perto do limite do dia, o que sobra fica para confirmar conta e trocar senha
        var outro = conta("GESTOR");
        long outra = banda(outro);
        entrarNaBanda(outro, outra, conta("MUSICO"));
        banco.update("INSERT INTO email_dia (dia, enviados, falhas) VALUES (?, 70, 0) ON CONFLICT (dia) DO UPDATE SET enviados = 70", LocalDate.now(ZoneId.of("America/Sao_Paulo")));
        clearInvocations(emailService);
        chamar("POST", "/eventos/banda/" + outra, outro, evento).exige(201);
        verify(emailService, never()).enviar(anyList());
        banco.update("DELETE FROM email_dia");
    }

    @Test
    void repetirOLancamentoNaoDuplica() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        String json = "{\"tipo\": \"RECEITA\", \"valor\": %d, \"eventoId\": 0, \"pedido\": \"" + UUID.randomUUID() + "\"}";
        long primeiro = chamar("POST", "/financeiro/banda/" + banda, gestor, json.formatted(10)).exige(200).id("$.id");
        var segundo = chamar("POST", "/financeiro/banda/" + banda, gestor, json.formatted(25)).exige(200);
        assertThat(segundo.id("$.id")).isEqualTo(primeiro);
        assertThat(chamar("GET", "/financeiro/banda/" + banda, gestor, null).<List<Double>>get("$[*].valor")).containsExactly(25.0);
    }

    @Test
    void setlistNaoPerdeAMudancaDeOutraPessoa() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        long a = musica(gestor, banda), b = musica(gestor, banda), c = musica(gestor, banda);
        chamar("POST", "/eventos/banda/" + banda, gestor, "{\"tipo\": \"SHOW\", \"inicio\": \"%1$sT19:00:00\", \"fim\": \"%1$sT21:00:00\"}".formatted(LocalDate.now().plusDays(9))).exige(201);
        long show = banco.queryForObject("SELECT id FROM evento WHERE banda_id = ?", Long.class, banda);
        String json = "{\"musicas\": %s, \"antes\": %s}", caminho = "/eventos/" + show + "/setlist";
        chamar("PUT", caminho, gestor, json.formatted(List.of(a), "[]")).exige(200);
        chamar("PUT", caminho, gestor, json.formatted(List.of(a, b), List.of(a))).exige(200);
        chamar("PUT", caminho, gestor, json.formatted(List.of(a, c), List.of(a))).exige(409);
        assertThat(chamar("GET", caminho, gestor, null).<List<Integer>>get("$.musicas[*].id")).containsExactly((int) a, (int) b);
    }

    @Test
    void cincoBandasPorDonoComOEspacoSomado() {
        var gestor = conta("GESTOR");
        long primeira = banda(gestor), segunda = banda(gestor);
        for (int i = 0; i < 3; i++) banda(gestor);
        chamar("POST", "/bandas", gestor, "{\"nome\": \"Sexta\"}").exige(409);

        banco.update("INSERT INTO arquivo (banda_id, musica_id, tipo, nome, chave, formato, tamanho, pronto, criado_em) VALUES (?, ?, 'CIFRA', 'a', ?, 'application/pdf', ?, true, now())",
                primeira, musica(gestor, primeira), UUID.randomUUID().toString(), 200L * 1024 * 1024);
        chamar("POST", "/arquivos", gestor, "{\"tipo\": \"CIFRA\", \"donoId\": %d, \"nome\": \"b.pdf\", \"formato\": \"application/pdf\", \"tamanho\": 10}".formatted(musica(gestor, segunda))).exige(409);
    }

    @Test
    void bandasPedidasJuntasParamEmCinco() {
        var gestor = conta("GESTOR");
        assertThat(juntos(10, i -> chamar("POST", "/bandas", gestor, "{\"nome\": \"Junta %d\"}".formatted(i)))).containsOnly(200, 409);
        assertThat(banco.queryForObject("SELECT count(*) FROM membro_banda WHERE usuario_id = ? AND dono", Integer.class, gestor.id())).isEqualTo(5);
    }

    @Test
    void umaBandaNaoEncheOBanco() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        long musica = musica(gestor, banda);
        String show = "{\"tipo\": \"SHOW\", \"inicio\": \"%1$sT19:00:00\", \"fim\": \"%1$sT21:00:00\"}".formatted(LocalDate.now().plusDays(9));
        String lancamento = "{\"tipo\": \"RECEITA\", \"valor\": 10}";
        chamar("POST", "/eventos/banda/" + banda, gestor, show).exige(201);
        chamar("POST", "/financeiro/banda/" + banda, gestor, lancamento).exige(200);
        banco.update("INSERT INTO musica (banda_id, nome, status) SELECT ?, 'M', 'NOVA' FROM generate_series(2, 3000)", banda);
        banco.update("INSERT INTO evento (banda_id, tipo, inicio, fim) SELECT ?, 'ENSAIO', now(), now() + interval '1 hour' FROM generate_series(2, 5000)", banda);
        banco.update("INSERT INTO financeiro (banda_id, tipo, valor, data_transacao, categoria, status) SELECT ?, 'RECEITA', 1, current_date, 'Outros', 'PAGO' FROM generate_series(2, 10000)", banda);
        chamar("POST", "/musicas/banda/" + banda, gestor, "{\"nome\": \"Mais uma\"}").exige(409);
        chamar("POST", "/eventos/banda/" + banda, gestor, show).exige(409);
        chamar("POST", "/financeiro/banda/" + banda, gestor, lancamento).exige(409);
        // O que já existe continua podendo mudar
        chamar("PUT", "/musicas/" + musica, gestor, "{\"nome\": \"Outro nome\"}").exige(200);
    }

    @Test
    void buscaDePessoasPedeTresLetrasETemLimite() {
        var gestor = conta("GESTOR");
        banda(gestor);
        String nome = "Zequinha" + gestor.id();
        banco.update("UPDATE usuario SET nome = ? WHERE id = ?", nome, conta("MUSICO").id());
        assertThat(chamar("GET", "/usuarios/buscar?nome=ze", gestor, null).exige(200).<List<String>>get("$[*].nome")).isEmpty();
        assertThat(chamar("GET", "/usuarios/buscar?nome=" + nome, gestor, null).exige(200).<List<String>>get("$[*].nome")).containsExactly(nome);
        for (int i = 0; i < 18; i++) chamar("GET", "/usuarios/buscar?nome=nada", gestor, null).exige(200);
        chamar("GET", "/usuarios/buscar?nome=nada", gestor, null).exige(429);
    }

    @Test
    void emailRepetidoNaoVaiParaOLog(CapturedOutput saida) {
        juntos(5, i -> chamar("POST", "/conta", null, "{\"nome\": \"Dup\", \"email\": \"segredo-do-log@teste.com\", \"senha\": \"%s\"}".formatted(SENHA)));
        assertThat(saida.getAll()).doesNotContain("segredo-do-log@teste.com");
    }

    @Test
    void valoresAbsurdosSaoRecusados() {
        var gestor = conta("GESTOR");
        chamar("POST", "/bandas", gestor, "{\"nome\": \"X\", \"descricao\": \"%s\"}".formatted("d".repeat(3001))).exige(400);
        long banda = banda(gestor);
        chamar("GET", "/bandas/" + banda + "/historico?dia=%2B999999999-12-31", gestor, null).exige(400);
        chamar("GET", "/bandas/" + banda + "/historico?dia=" + LocalDate.now(), gestor, null).exige(200);
    }
}
