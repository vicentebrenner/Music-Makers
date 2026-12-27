package com.musicMakers.Projeto;

import com.musicMakers.Projeto.service.HistoricoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;

class HistoricoTest extends ApiTest {

    @Autowired
    private HistoricoService historicoService;

    @Test
    void mostraQuemMexeuEmQueEOAntesEDepois() {
        var gestor = conta("GESTOR");
        var ana = conta("MUSICO");
        long banda = banda(gestor), membro = entrarNaBanda(gestor, banda, ana);
        permitir(gestor, membro, "repertorio");
        long musica = musica(ana, banda);
        chamar("PUT", "/musicas/" + musica, ana, """
                {"tom": "Am"}""").exige(200);
        chamar("PUT", "/musicas/" + musica, ana, """
                {"tom": "Am"}""").exige(200);
        chamar("DELETE", "/musicas/" + musica, ana, null).exige(204);
        long gasto = lancamento(gestor, banda);
        chamar("PUT", "/financeiro/" + gasto, gestor, """
                {"valor": 1500.5}""").exige(200);
        chamar("PUT", "/financeiro/" + gasto, gestor, """
                {"valor": 1600}""").exige(200);

        var tudo = historico(gestor, banda, "");
        assertThat(tipos(tudo)).containsExactly("LANCAMENTO_MUDADO", "LANCAMENTO_CRIADO", "MUSICA_EXCLUIDA", "MUSICA_MUDADA", "MUSICA_CRIADA",
                "INTEGRANTE_MUDADO", "INTEGRANTE_ENTROU", "CONVITE_ENVIADO");
        assertThat(tudo.<List<String>>get("$.itens[0].mudancas[*].campo")).containsExactly("valor");
        assertThat(tudo.<String>get("$.itens[0].mudancas[0].de")).isEqualTo("1500.50");
        assertThat(tudo.<String>get("$.itens[0].mudancas[0].para")).isEqualTo("1600.00");
        assertThat(tudo.id("$.itens[2].pessoa.id")).isEqualTo(ana.id());
        assertThat(tudo.<String>get("$.itens[2].item")).isEqualTo("Música Teste");
        assertThat(tudo.<List<String>>get("$.itens[5].mudancas[*].campo")).contains("acessoRepertorio");
        assertThat(tudo.<List<?>>get("$.pessoas")).hasSize(2);

        var hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        assertThat(tipos(historico(gestor, banda, "?tela=CAIXA"))).containsExactly("LANCAMENTO_MUDADO", "LANCAMENTO_CRIADO");
        assertThat(tipos(historico(gestor, banda, "?tela=REPERTORIO&dia=" + hoje + "&pessoa=" + ana.id()))).hasSize(3);
        assertThat(tipos(historico(gestor, banda, "?dia=" + hoje.minusDays(1)))).isEmpty();
        assertThat(tipos(historico(gestor, banda, "?tela=REPERTORIO&pessoa=" + gestor.id()))).isEmpty();
        chamar("GET", "/bandas/" + banda + "/historico?tela=OUTRA", gestor, null).exige(400);
    }

    @Test
    void soOGestorDaBandaVeENinguemApaga() {
        var gestor = conta("GESTOR");
        var ana = conta("MUSICO");
        long banda = banda(gestor), membro = entrarNaBanda(gestor, banda, ana);
        chamar("PUT", "/bandas/membros/" + membro, gestor, """
                {"gestor": false, "permissoes": {"agenda": true, "repertorio": true, "financeiro": true, "membros": true}}""").exige(200);
        String caminho = "/bandas/" + banda + "/historico";
        chamar("GET", caminho, null, null).exige(401);
        chamar("GET", caminho, ana, null).exige(403);
        chamar("GET", caminho, conta("GESTOR"), null).exige(403);
        assertThat(chamar("DELETE", caminho, gestor, null).status()).isIn(404, 405);
    }

    @Test
    void contaExcluidaSomeDoHistoricoMasOQueFezFica() {
        var gestor = conta("GESTOR");
        var ana = conta("MUSICO");
        long banda = banda(gestor), membro = entrarNaBanda(gestor, banda, ana);
        permitir(gestor, membro, "repertorio");
        musica(ana, banda);
        banco.update("DELETE FROM usuario WHERE id = ?", ana.id());
        var tudo = historico(gestor, banda, "");
        assertThat(tipos(tudo)).containsExactly("MUSICA_CRIADA", "INTEGRANTE_MUDADO", "INTEGRANTE_ENTROU", "CONVITE_ENVIADO");
        assertThat(tudo.<Object>get("$.itens[0].pessoa")).isNull();
        assertThat(tudo.<Object>get("$.itens[1].alvo")).isNull();
        assertThat(tudo.<List<?>>get("$.pessoas")).hasSize(1);
    }

    @Test
    void setlistSeguidoViraUmaLinhaECacheFicaPorPessoa() {
        var gestor = conta("GESTOR");
        var ana = conta("MUSICO");
        long banda = banda(gestor);
        entrarNaBanda(gestor, banda, ana);
        long show = show(gestor, banda), a = musica(gestor, banda), b = musica(gestor, banda);
        chamar("PUT", "/musicas/" + b, gestor, """
                {"nome": "Outra"}""").exige(200);
        for (String ordem : List.of("[" + a + "]", "[" + a + "," + b + "]", "[" + b + "," + a + "]")) {
            chamar("PUT", "/eventos/" + show + "/setlist", gestor, "{\"musicas\": " + ordem + "}").exige(200);
        }
        var agenda = historico(gestor, banda, "?tela=AGENDA");
        assertThat(tipos(agenda)).containsExactly("SETLIST_MUDADO", "EVENTO_CRIADO");
        assertThat(agenda.<Object>get("$.itens[0].mudancas[0].de")).isNull();
        assertThat(agenda.<String>get("$.itens[0].mudancas[0].para")).isEqualTo("Outra\nMúsica Teste");
        chamar("PUT", "/eventos/" + show + "/setlist", gestor, "{\"musicas\": []}").exige(200);
        assertThat(tipos(historico(gestor, banda, "?tela=AGENDA"))).containsExactly("EVENTO_CRIADO");

        String parte = "{\"partes\": [{\"usuarioId\": %d, \"valor\": %d}]}";
        chamar("PUT", "/eventos/" + show + "/cache", gestor, parte.formatted(ana.id(), 100)).exige(200);
        chamar("PUT", "/eventos/" + show + "/cache", gestor, parte.formatted(ana.id(), 100)).exige(200);
        chamar("PUT", "/eventos/" + show + "/cache", gestor, parte.formatted(gestor.id(), 50)).exige(200);
        var caixa = historico(gestor, banda, "?tela=CAIXA");
        assertThat(tipos(caixa)).containsExactly("CACHE_MUDADO", "CACHE_MUDADO", "CACHE_MUDADO");
        assertThat(caixa.<List<String>>get("$.itens[*].mudancas[0].para")).containsExactly("50.00", null, "100.00");
    }

    @Test
    void registraAgendaVagasEBanda() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), show = show(gestor, banda), vaga = vaga(gestor, banda, "");
        chamar("DELETE", "/eventos/" + show + "?alcance=UM&avisar=false", gestor, null).exige(204);
        chamar("DELETE", "/vagas/" + vaga, gestor, null).exige(204);
        chamar("PUT", "/bandas/" + banda, gestor, """
                {"nome": "Nome novo"}""").exige(200);
        var tudo = historico(gestor, banda, "");
        assertThat(tipos(tudo)).containsExactly("BANDA_MUDADA", "VAGA_EXCLUIDA", "EVENTO_EXCLUIDO", "VAGA_CRIADA", "EVENTO_CRIADO");
        assertThat(tudo.<String>get("$.itens[0].mudancas[0].de")).isEqualTo("Banda Teste");
        chamar("DELETE", "/bandas/" + banda, gestor, null).exige(204);
        assertThat(banco.queryForObject("SELECT count(*) FROM historico WHERE banda_id = ?", Integer.class, banda)).isZero();
    }

    @Test
    void vemEmPaginasESomeDepoisDeSeisMeses() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        LongStream.range(0, 31).forEach(i -> musica(gestor, banda));
        var primeira = historico(gestor, banda, "");
        assertThat(tipos(primeira)).hasSize(30);
        assertThat(primeira.<Boolean>get("$.temMais")).isTrue();
        var segunda = historico(gestor, banda, "?antesDe=" + primeira.id("$.itens[29].id"));
        assertThat(tipos(segunda)).hasSize(1);
        assertThat(segunda.<Boolean>get("$.temMais")).isFalse();

        banco.update("UPDATE historico SET criado_em = now() - interval '181 days' WHERE id = ?", segunda.id("$.itens[0].id"));
        historicoService.limpar();
        assertThat(historico(gestor, banda, "").<Boolean>get("$.temMais")).isFalse();
    }

    private Resposta historico(Conta conta, long banda, String filtro) {
        return chamar("GET", "/bandas/" + banda + "/historico" + filtro, conta, null).exige(200);
    }

    private static List<String> tipos(Resposta historico) {
        return historico.get("$.itens[*].tipo");
    }

    private long show(Conta gestor, long banda) {
        String dia = LocalDate.now().plusDays(10).toString();
        chamar("POST", "/eventos/banda/" + banda, gestor, """
                {"tipo": "SHOW", "titulo": "Show de teste", "inicio": "%sT20:00:00", "fim": "%sT22:00:00"}""".formatted(dia, dia)).exige(201);
        return banco.queryForObject("SELECT id FROM evento WHERE banda_id = ?", Long.class, banda);
    }
}
