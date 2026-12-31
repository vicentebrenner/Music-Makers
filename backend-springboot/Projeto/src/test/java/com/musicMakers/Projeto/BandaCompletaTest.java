package com.musicMakers.Projeto;

import com.musicMakers.Projeto.service.MembroService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class BandaCompletaTest extends ApiTest {

    @Autowired
    private MembroService membroService;

    @Test
    void musicoCriaBandaEViraDono() {
        var musico = conta("MUSICO");
        long banda = banda(musico);
        var minhas = chamar("GET", "/bandas", musico, null).exige(200);
        assertThat(minhas.id("$[0].banda.id")).isEqualTo(banda);
        assertThat(minhas.<Boolean>get("$[0].dono")).isTrue();
        assertThat(vaga(musico, banda, "")).isPositive();
    }

    @Test
    void quemSaiAvisaOsGestores() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), show = show(gestor, banda);
        var musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        chamar("PUT", "/eventos/" + show + "/cache", gestor, """
                {"partes": [{"usuarioId": %d, "valor": 300}]}""".formatted(musico.id())).exige(200);
        chamar("DELETE", "/bandas/" + banda + "/saida", musico, null);
        assertThat(chamar("GET", "/avisos", gestor, null).exige(200).<String>get("$.avisos[0].tipo")).isEqualTo("SAIU_COM_CACHE");

        var outro = conta("MUSICO");
        entrarNaBanda(gestor, banda, outro);
        chamar("DELETE", "/bandas/" + banda + "/saida", outro, null);
        assertThat(chamar("GET", "/avisos", gestor, null).exige(200).<String>get("$.avisos[0].tipo")).isEqualTo("INTEGRANTE_SAIU");
    }

    @Test
    void agendaVaiAteDoisAnos() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        chamar("GET", "/eventos/banda/" + banda + "?de=2026-07-04&ate=2028-06-23", gestor, null).exige(200);
        chamar("GET", "/eventos/banda/" + banda + "?de=2026-07-04&ate=2028-07-05", gestor, null).exige(400);
    }

    @Test
    void setlistGuardaAOrdemETodoMembroVe() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), show = show(gestor, banda);
        long a = musica(gestor, banda), b = musica(gestor, banda), c = musica(gestor, banda);
        chamar("PUT", "/musicas/" + a, gestor, """
                {"tom": "Am", "bpm": 120, "duracao": 215, "link": "https://exemplo.com/a"}""").exige(200);
        setlist(gestor, show, List.of(a, b, c)).exige(200);
        setlist(gestor, show, List.of(c, a, b)).exige(200);
        assertThat(ordem(gestor, show)).containsExactly((int) c, (int) a, (int) b);

        var musico = conta("MUSICO");
        long membro = entrarNaBanda(gestor, banda, musico);
        assertThat(chamar("GET", "/eventos/" + show, musico, null).exige(200).id("$.eventos[0].musicas")).isEqualTo(3);
        var visto = chamar("GET", "/eventos/" + show + "/setlist", musico, null).exige(200);
        assertThat(visto.<Integer>get("$.musicas[1].duracao")).isEqualTo(215);
        assertThat(visto.<List<?>>get("$.musicas[1].arquivos")).isEmpty();
        assertThat(visto.<Boolean>get("$.podeEditar")).isFalse();
        setlist(musico, show, List.of(a)).exige(403);
        permitir(gestor, membro, "repertorio");
        chamar("DELETE", "/musicas/" + a, musico, null).exige(204);
        assertThat(ordem(musico, show)).containsExactly((int) c, (int) b);
        setlist(musico, show, List.of(b)).exige(200);
        assertThat(ordem(musico, show)).containsExactly((int) b);

        // A mesma música abre o show e volta no bis
        long d = musica(gestor, banda);
        setlist(gestor, show, List.of(b, d, b)).exige(200);
        assertThat(ordem(musico, show)).containsExactly((int) b, (int) d, (int) b);
        setlist(gestor, show, List.of(d, b)).exige(200);
        assertThat(ordem(musico, show)).containsExactly((int) d, (int) b);
        var outro = conta("GESTOR");
        long alheia = musica(outro, banda(outro));
        setlist(gestor, show, List.of(alheia)).exige(404);
        setlist(outro, show, List.of()).exige(403);
        chamar("GET", "/eventos/" + show + "/setlist", outro, null).exige(403);
        chamar("GET", "/eventos/" + show, outro, null).exige(403);
        assertThat(chamar("GET", "/eventos/" + show, musico, null).exige(200).id("$.eventos[0].id")).isEqualTo(show);
    }

    @Test
    void caixaPorMesSoContaOQueFoiPago() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var hoje = LocalDate.now(ZoneId.of("America/Sao_Paulo"));
        String dados = "{\"tipo\": \"%s\", \"valor\": %s, \"status\": \"%s\", \"dataTransacao\": \"%s\"}";
        for (String json : List.of(dados.formatted("RECEITA", "100.50", "PAGO", hoje), dados.formatted("DESPESA", "30", "PAGO", hoje),
                dados.formatted("RECEITA", "999", "PENDENTE", hoje), dados.formatted("DESPESA", "80", "PAGO", hoje.minusMonths(5)),
                dados.formatted("RECEITA", "999", "PAGO", hoje.minusMonths(6)), dados.formatted("RECEITA", "999", "PAGO", hoje.plusMonths(1)))) {
            chamar("POST", "/financeiro/banda/" + banda, gestor, json).exige(200);
        }
        var meses = chamar("GET", "/financeiro/banda/" + banda + "/meses", gestor, null).exige(200);
        assertThat(meses.<List<String>>get("$[*].mes")).containsExactly(hoje.minusMonths(5).toString().substring(0, 7), hoje.toString().substring(0, 7));
        assertThat(meses.<List<Number>>get("$[*].entrou")).extracting(Number::doubleValue).containsExactly(0.0, 100.5);
        assertThat(meses.<List<Number>>get("$[*].saiu")).extracting(Number::doubleValue).containsExactly(80.0, 30.0);
        chamar("GET", "/financeiro/banda/" + banda + "/meses", conta("GESTOR"), null).exige(403);
        chamar("GET", "/musicas/busca?nome=abc", null, null).exige(401);
        assertThat(chamar("GET", "/musicas/busca?nome=ab", gestor, null).exige(200).<List<?>>get("$")).isEmpty();
    }

    @Test
    void naoSalvaPorCimaDaMudancaDeOutraPessoa() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), id = musica(gestor, banda);
        int aberta = chamar("GET", "/musicas/banda/" + banda, gestor, null).get("$[0].versao");
        String corpo = "{\"letra\": \"%s\", \"versao\": %d}";
        int nova = chamar("PUT", "/musicas/" + id, gestor, corpo.formatted("primeira", aberta)).exige(200).get("$.versao");
        assertThat(nova).isNotEqualTo(aberta);
        // A resposta se perdeu e a mesma mudança veio de novo: já está salva
        chamar("PUT", "/musicas/" + id, gestor, corpo.formatted("primeira", aberta)).exige(200);
        chamar("PUT", "/musicas/" + id, gestor, corpo.formatted("segunda", aberta)).exige(409);
        assertThat(chamar("GET", "/musicas/banda/" + banda, gestor, null).<String>get("$[0].letra")).isEqualTo("primeira");
        chamar("PUT", "/musicas/" + id, gestor, corpo.formatted("segunda", nova)).exige(200);
    }

    @Test
    void compromissoENegociacaoTambemAvisam() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        String dia = java.time.LocalDate.now().plusDays(30).toString();
        String evento = "{\"tipo\": \"SHOW\", \"inicio\": \"DIAT20:00\", \"fim\": \"DIAT22:00\", \"local\": \"%s\", \"versao\": %s}".replace("DIA", dia);
        chamar("POST", "/eventos/banda/" + banda, gestor, evento.formatted("Praça", null)).exige(201);
        String agenda = "/eventos/banda/" + banda + "?de=" + dia + "&ate=" + dia;
        var show = chamar("GET", agenda, gestor, null).exige(200);
        int aberta = show.get("$.eventos[0].versao"), id = show.get("$.eventos[0].id");
        chamar("PUT", "/eventos/" + id, gestor, evento.formatted("Clube", aberta)).exige(200);
        chamar("PUT", "/eventos/" + id, gestor, evento.formatted("Clube", aberta)).exige(200);
        chamar("PUT", "/eventos/" + id, gestor, evento.formatted("Salão", aberta)).exige(409);
        assertThat(chamar("GET", agenda, gestor, null).<String>get("$.eventos[0].local")).isEqualTo("Clube");

        String negociacao = "{\"titulo\": \"Baile\", \"valor\": 1000, \"anotacoes\": \"%s\", \"versao\": %s}";
        chamar("POST", "/negociacoes/banda/" + banda, gestor, negociacao.formatted("", null)).exige(201);
        String quadro = "/negociacoes/banda/" + banda;
        int cartao = chamar("GET", quadro, gestor, null).get("$[0].id"), lida = chamar("GET", quadro, gestor, null).get("$[0].versao");
        // Mudar de etapa não mexe no formulário
        chamar("PUT", "/negociacoes/" + cartao + "/etapa", gestor, "{\"etapa\": \"PROPOSTA\"}").exige(200);
        chamar("PUT", "/negociacoes/" + cartao, gestor, negociacao.formatted("som próprio", lida)).exige(200);
        chamar("PUT", "/negociacoes/" + cartao, gestor, negociacao.formatted("som próprio", lida)).exige(200);
        chamar("PUT", "/negociacoes/" + cartao, gestor, negociacao.formatted("outra coisa", lida)).exige(409);
        assertThat(chamar("GET", quadro, gestor, null).<String>get("$[0].anotacoes")).isEqualTo("som próprio");
    }

    @Test
    void dadoInvalidoTemRespostaCerta() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        chamar("PUT", "/bandas/" + banda, gestor, "{\"estado\": \"XX\"}").exige(400);
        chamar("PUT", "/bandas/" + banda, gestor, "{\"estado\": \"SC\"}").exige(200);
        chamar("PUT", "/bandas/" + banda, gestor, "{\"estado\": \"\"}").exige(200);
        chamar("POST", "/musicas/banda/" + banda, gestor, "{\"nome\": \"a\\u0000b\"}").exige(400);
    }

    @Test
    void musicaLimpaCampoEValida() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), id = musica(gestor, banda);
        chamar("PUT", "/musicas/" + id, gestor, """
                {"tom": "C", "bpm": 90}""").exige(200);
        chamar("PUT", "/musicas/" + id, gestor, """
                {"status": "PRONTA"}""").exige(200);
        assertThat(chamar("GET", "/musicas/banda/" + banda, gestor, null).<String>get("$[0].tom")).isEqualTo("C");
        var limpa = chamar("PUT", "/musicas/" + id, gestor, """
                {"tom": "", "bpm": 0}""").exige(200);
        assertThat(limpa.<Object>get("$.tom")).isNull();
        assertThat(limpa.<Object>get("$.bpm")).isNull();
        chamar("PUT", "/musicas/" + id, gestor, """
                {"link": "javascript:alert(1)"}""").exige(400);
    }

    @Test
    void cacheVaiParaOCaixaEAPessoaVeSoAParteDela() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), show = show(gestor, banda);
        var ana = conta("MUSICO");
        var leo = conta("MUSICO");
        entrarNaBanda(gestor, banda, ana);
        entrarNaBanda(gestor, banda, leo);
        chamar("POST", "/financeiro/banda/" + banda, gestor, """
                {"tipo": "RECEITA", "valor": 1000, "eventoId": %d}""".formatted(show)).exige(200);
        chamar("POST", "/financeiro/banda/" + banda, gestor, """
                {"tipo": "DESPESA", "valor": 100, "eventoId": %d}""".formatted(show)).exige(200);
        dividir(gestor, show, parte(ana, "300.50"), parte(leo, "299.50")).exige(200);

        var tudo = cache(gestor, show);
        assertThat(tudo.<Number>get("$.entrou").doubleValue()).isEqualTo(1000);
        assertThat(tudo.<Number>get("$.gastos").doubleValue()).isEqualTo(100);
        assertThat(tudo.<List<?>>get("$.pessoas")).hasSize(3);
        var painel = chamar("GET", "/painel", ana, null).exige(200);
        assertThat(painel.<Number>get("$.meuCache.aReceber").doubleValue()).isPositive();
        assertThat(painel.<Number>get("$.meuCache.recebido").doubleValue()).isZero();
        var daAna = cache(ana, show);
        assertThat(daAna.<List<?>>get("$.partes")).hasSize(1);
        assertThat(daAna.<Number>get("$.partes[0].valor").doubleValue()).isEqualTo(300.5);
        assertThat(daAna.<Object>get("$.entrou")).isNull();
        assertThat(daAna.<Object>get("$.pessoas")).isNull();
        dividir(ana, show, parte(ana, "900")).exige(403);

        chamar("PUT", "/financeiro/" + tudo.id("$.partes[0].lancamentoId"), gestor, """
                {"status": "PAGO"}""").exige(200);
        dividir(gestor, show, parte(ana, "10")).exige(409);
        dividir(gestor, show, parte(leo, "10"), parte(leo, "20")).exige(400);
        dividir(gestor, show, parte(conta("MUSICO"), "10")).exige(404);
        dividir(gestor, show, parte(leo, "0")).exige(400);
        dividir(gestor, show, parte(leo, "400"), parte(gestor, "100")).exige(200);
        assertThat(cache(gestor, show).<List<Number>>get("$.partes[*].valor")).extracting(Number::doubleValue).containsExactly(300.5, 400.0, 100.0);
        assertThat(chamar("GET", "/financeiro/banda/" + banda, gestor, null).exige(200).<List<?>>get("$")).hasSize(5);

        var intruso = conta("GESTOR");
        long outra = banda(intruso);
        chamar("GET", "/eventos/" + show + "/cache", intruso, null).exige(403);
        chamar("POST", "/financeiro/banda/" + outra, intruso, """
                {"tipo": "RECEITA", "valor": 1, "eventoId": %d}""".formatted(show)).exige(404);
    }

    @Test
    void financeiroFiltraPorPeriodoESoltaDoShow() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), show = show(gestor, banda);
        long id = chamar("POST", "/financeiro/banda/" + banda, gestor, """
                {"tipo": "RECEITA", "valor": 10, "dataTransacao": "2026-03-31", "eventoId": %d}""".formatted(show)).exige(200).id("$.id");
        assertThat(noPeriodo(gestor, banda, "2026-03-01", "2026-03-31")).hasSize(1);
        assertThat(noPeriodo(gestor, banda, "2026-04-01", "2026-04-30")).isEmpty();
        var mantem = chamar("PUT", "/financeiro/" + id, gestor, """
                {"valor": 20}""").exige(200);
        assertThat(mantem.id("$.evento.id")).isEqualTo(show);
        var solto = chamar("PUT", "/financeiro/" + id, gestor, """
                {"eventoId": 0}""").exige(200);
        assertThat(solto.<Object>get("$.evento")).isNull();
    }

    @Test
    void soODonoExcluiABandaETiraOCargo() {
        var ana = conta("GESTOR");
        long banda = banda(ana);
        var leo = conta("MUSICO");
        long membroLeo = entrarNaBanda(ana, banda, leo);
        long membroAna = membroDe(ana, banda);
        var bia = conta("MUSICO");
        long membroBia = entrarNaBanda(ana, banda, bia);

        chamar("PUT", "/bandas/membros/" + membroLeo, leo, integrante("Dono", true)).exige(403);
        // Dono sozinho no cargo não sai nem deixa de ser gestor
        chamar("DELETE", "/bandas/" + banda + "/saida", ana, null).exige(409);
        chamar("PUT", "/bandas/membros/" + membroAna, ana, integrante("Voz", false)).exige(409);

        chamar("PUT", "/bandas/membros/" + membroLeo, ana, integrante("Bateria", true)).exige(200);
        chamar("PUT", "/bandas/membros/" + membroBia, leo, integrante("Baixo", true)).exige(200);
        var minhas = chamar("GET", "/bandas", leo, null).exige(200);
        assertThat(minhas.<List<?>>get("$[0].modulos")).hasSize(5);
        assertThat(minhas.<Boolean>get("$[0].dono")).isFalse();
        chamar("GET", "/usuarios/buscar?nome=" + ana.email(), leo, null).exige(200);

        chamar("DELETE", "/bandas/" + banda, leo, null).exige(403);
        chamar("PUT", "/bandas/" + banda + "/dono/" + membroLeo, leo, null).exige(403);
        chamar("DELETE", "/bandas/membros/" + membroAna, leo, null).exige(409);
        chamar("PUT", "/bandas/membros/" + membroAna, leo, integrante("Voz", false)).exige(409);
        chamar("PUT", "/bandas/membros/" + membroBia, leo, integrante("Baixo", false)).exige(403);
        // Mudar só a função de outro gestor continua podendo, e cada um deixa o próprio cargo
        chamar("PUT", "/bandas/membros/" + membroBia, leo, integrante("Baixo e voz", true)).exige(200);
        chamar("PUT", "/bandas/membros/" + membroBia, bia, integrante("Baixo", false)).exige(200);
        chamar("PUT", "/bandas/membros/" + membroLeo, ana, integrante("Bateria", false)).exige(200);
    }

    @Test
    void donoPassaABandaESai() {
        var ana = conta("GESTOR");
        long banda = banda(ana), outra = banda(ana);
        var leo = conta("MUSICO");
        long membroLeo = entrarNaBanda(ana, banda, leo), membroAna = membroDe(ana, banda);
        var bia = conta("MUSICO");
        long membroBia = entrarNaBanda(ana, banda, bia);
        String senha = "{\"senha\": \"%s\"}".formatted(SENHA);

        chamar("PUT", "/bandas/" + banda + "/dono/" + membroDe(ana, outra), ana, null).exige(404);
        chamar("PUT", "/bandas/" + banda + "/dono/" + membroAna, ana, null).exige(409);
        chamar("DELETE", "/usuarios/" + ana.id(), ana, senha).exige(409);

        // Ao mesmo tempo, só uma troca vale, e a banda nunca fica com dois donos nem sem nenhum
        var trocas = Stream.of(membroLeo, membroBia).map(m -> CompletableFuture.supplyAsync(() -> chamar("PUT", "/bandas/" + banda + "/dono/" + m, ana, null).status())).toList();
        assertThat(trocas.stream().map(CompletableFuture::join).filter(s -> s == 200)).hasSize(1);
        assertThat(banco.queryForObject("SELECT count(*) FROM membro_banda WHERE dono AND gestor AND banda_id = ?", Integer.class, banda)).isEqualTo(1);

        var dono = chamar("GET", "/bandas", leo, null).<Boolean>get("$[0].dono") ? leo : bia;
        long proximo = dono == leo ? membroBia : membroLeo;
        assertThat(chamar("GET", "/avisos", dono, null).<List<String>>get("$.avisos[*].tipo")).contains("BANDA_PASSADA");
        assertThat(chamar("GET", "/bandas", ana, null).<Boolean>get("$[0].gestor")).isTrue();
        chamar("DELETE", "/bandas/" + banda, ana, null).exige(403);
        chamar("DELETE", "/bandas/" + banda + "/saida", ana, null).exige(204);
        chamar("DELETE", "/bandas/" + banda + "/saida?novoDono=" + proximo, dono, null).exige(204);
        chamar("GET", "/bandas/" + banda + "/membros", dono, null).exige(403);
        var ultimo = dono == leo ? bia : leo;
        assertThat(chamar("GET", "/bandas", ultimo, null).<Boolean>get("$[0].dono")).isTrue();
        assertThat(chamar("GET", "/bandas/" + banda + "/historico", ultimo, null).exige(200).<List<String>>get("$.itens[*].tipo")).contains("BANDA_PASSADA", "INTEGRANTE_SAIU");
        chamar("DELETE", "/bandas/" + banda + "/saida", ultimo, null).exige(409);
        chamar("DELETE", "/bandas/" + banda, ultimo, null).exige(204);
    }

    @Test
    void gestorTemporarioPerdeOCargoNoDia() {
        var ana = conta("GESTOR");
        long banda = banda(ana);
        var leo = conta("MUSICO");
        long membroLeo = entrarNaBanda(ana, banda, leo);
        var bia = conta("MUSICO");
        long membroBia = entrarNaBanda(ana, banda, bia);
        LocalDate hoje = LocalDate.now();
        chamar("PUT", "/bandas/membros/" + membroLeo, ana, temporario(hoje.minusDays(1))).exige(400);
        chamar("PUT", "/bandas/membros/" + membroLeo, ana, temporario(hoje)).exige(200);
        chamar("GET", "/financeiro/banda/" + banda, leo, null).exige(200);
        // Não estica o próprio prazo nem dá o cargo a outra pessoa
        chamar("PUT", "/bandas/membros/" + membroLeo, leo, temporario(hoje.plusDays(30))).exige(403);
        chamar("PUT", "/bandas/membros/" + membroLeo, leo, integrante("Voz", true)).exige(403);
        chamar("PUT", "/bandas/membros/" + membroBia, leo, integrante("Voz", true)).exige(403);

        banco.update("UPDATE membro_banda SET gestor_ate = ? WHERE id = ?", hoje.minusDays(1), membroLeo);
        chamar("GET", "/financeiro/banda/" + banda, leo, null).exige(403);
        assertThat(chamar("GET", "/bandas", leo, null).<Boolean>get("$[0].gestor")).isFalse();
        membroService.encerrarTemporarios();
        membroService.encerrarTemporarios();
        assertThat(banco.queryForObject("SELECT gestor FROM membro_banda WHERE id = ?", Boolean.class, membroLeo)).isFalse();
        assertThat(chamar("GET", "/bandas/" + banda + "/historico", ana, null).exige(200).<List<String>>get("$.itens[?(@.tipo == 'GESTOR_VENCEU')].pessoa.nome")).hasSize(1);
    }

    private static String temporario(LocalDate ate) {
        return """
                {"funcao": "Voz", "gestor": true, "gestorAte": "%s", "permissoes": {}}""".formatted(ate);
    }

    private long membroDe(Conta conta, long banda) {
        return ((Number) chamar("GET", "/bandas/" + banda + "/membros", conta, null).exige(200).<List<Object>>get("$[?(@.eu == true)].id").getFirst()).longValue();
    }

    @Test
    void cadaBandaTemOSeuPainel() {
        var gestor = conta("GESTOR");
        long primeira = banda(gestor), segunda = banda(gestor);
        musica(gestor, segunda);
        assertThat(chamar("GET", "/bandas", gestor, null).exige(200).<List<?>>get("$")).hasSize(2);
        assertThat(chamar("GET", "/painel", gestor, null).exige(200).id("$.banda.id")).isEqualTo(primeira);
        assertThat(chamar("GET", "/painel?banda=" + segunda, gestor, null).exige(200).id("$.repertorio.novas")).isEqualTo(1);
        chamar("GET", "/painel?banda=" + segunda, conta("GESTOR"), null).exige(403);
        chamar("GET", "/bandas", null, null).exige(401);
    }

    @Test
    void exportarEExcluirAConta() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), show = show(gestor, banda);
        var ana = conta("MUSICO");
        perfilDeGuitarrista(ana);
        entrarNaBanda(gestor, banda, ana);
        dividir(gestor, show, parte(ana, "300"), parte(gestor, "200")).exige(200);

        var dados = chamar("GET", "/conta/dados", ana, null).exige(200);
        assertThat(dados.<String>get("$.conta[0].email")).isEqualTo(ana.email());
        assertThat(dados.<String>get("$.perfilMusico[0].cidade")).isEqualTo("Montenegro");
        assertThat(dados.<String>get("$.bandas[0].banda")).isEqualTo("Banda Teste");
        assertThat(dados.<List<?>>get("$.cache")).hasSize(1);
        assertThat(dados.corpo()).doesNotContain("senha", "$2a$", "token", gestor.email(), "usuario_id");
        chamar("GET", "/conta/dados", null, null).exige(401);

        String certa = "{\"senha\": \"%s\"}".formatted(SENHA);
        chamar("DELETE", "/usuarios/" + ana.id(), ana, certa).exige(200);
        assertThat(chamar("GET", "/financeiro/banda/" + banda, gestor, null).exige(200).corpo()).contains("Cachê").doesNotContain("Conta MUSICO");

        var leo = conta("MUSICO");
        for (int i = 0; i < 5; i++) chamar("DELETE", "/usuarios/" + leo.id(), leo, "{\"senha\": \"senha-errada\"}").exige(400);
        chamar("DELETE", "/usuarios/" + leo.id(), leo, certa).exige(429);
    }

    private long show(Conta gestor, long banda) {
        chamar("POST", "/eventos/banda/" + banda, gestor, """
                {"tipo": "SHOW", "inicio": "2030-12-31T20:00", "fim": "2030-12-31T23:00"}""").exige(201);
        return chamar("GET", "/eventos/banda/" + banda + "?de=2030-12-31&ate=2030-12-31", gestor, null).id("$.eventos[0].id");
    }

    private Resposta setlist(Conta conta, long show, List<Long> musicas) {
        return chamar("PUT", "/eventos/" + show + "/setlist", conta, "{\"musicas\": " + musicas + "}");
    }

    private List<Integer> ordem(Conta conta, long show) {
        return chamar("GET", "/eventos/" + show + "/setlist", conta, null).exige(200).get("$.musicas[*].id");
    }

    private Resposta cache(Conta conta, long show) {
        return chamar("GET", "/eventos/" + show + "/cache", conta, null).exige(200);
    }

    private Resposta dividir(Conta conta, long show, String... partes) {
        return chamar("PUT", "/eventos/" + show + "/cache", conta, "{\"partes\": [" + String.join(",", partes) + "]}");
    }

    private static String parte(Conta conta, String valor) {
        return "{\"usuarioId\": %d, \"valor\": %s}".formatted(conta.id(), valor);
    }

    private static String integrante(String funcao, boolean gestor) {
        return "{\"funcao\": \"%s\", \"gestor\": %s, \"permissoes\": {}}".formatted(funcao, gestor);
    }

    private List<?> noPeriodo(Conta conta, long banda, String de, String ate) {
        return chamar("GET", "/financeiro/banda/" + banda + "?de=" + de + "&ate=" + ate, conta, null).exige(200).get("$");
    }
}
