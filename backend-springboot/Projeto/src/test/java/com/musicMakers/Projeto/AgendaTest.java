package com.musicMakers.Projeto;

import com.musicMakers.Projeto.repository.EventoRepository;
import com.musicMakers.Projeto.repository.UsuarioRepository;
import com.musicMakers.Projeto.service.AvisoAgenda;
import com.musicMakers.Projeto.service.EmailService.Mensagem;
import com.musicMakers.Projeto.service.EventoService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

class AgendaTest extends ApiTest {

    private static final LocalDate DIA = LocalDate.now(EventoService.FUSO).plusDays(10);

    @Autowired
    private UsuarioRepository usuarioRepository;
    @Autowired
    private EventoRepository eventoRepository;
    @Autowired
    private AvisoAgenda aviso;

    @Test
    void membroVeEResponde() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var musico = conta("MUSICO");
        long membro = entrarNaBanda(gestor, banda, musico);
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", "").exige(201);

        var agenda = listar(musico, banda).exige(200);
        long evento = agenda.id("$.eventos[0].id");
        assertThat(agenda.<Boolean>get("$.podeEditar")).isFalse();
        assertThat(agenda.<Object>get("$.eventos[0].pessoas")).isNull();
        responder(musico, evento, "VOU").exige(200);
        responder(musico, evento, "TALVEZ").exige(200);
        responder(musico, evento, "VOU").exige(200);

        var doGestor = listar(gestor, banda).exige(200);
        assertThat(doGestor.id("$.eventos[0].confirmados")).isEqualTo(1);
        assertThat(doGestor.<String>get("$.eventos[0].pessoas[1].resposta")).isEqualTo("VOU");
        assertThat(listar(musico, banda).<String>get("$.eventos[0].minhaResposta")).isEqualTo("VOU");
        assertThat(chamar("GET", "/painel", musico, null).exige(200).id("$.proximo.id")).isEqualTo(evento);

        criar(musico, banda, "ENSAIO", DIA, "10:00", "12:00", "").exige(403);
        chamar("DELETE", "/eventos/" + evento + "?avisar=false", musico, null).exige(403);
        permitir(gestor, membro, "agenda");
        criar(musico, banda, "ENSAIO", DIA, "10:00", "12:00", "").exige(201);
        chamar("DELETE", "/eventos/" + evento + "?avisar=false", musico, null).exige(204);
    }

    @Test
    void quemNaoEDaBandaNaoEntra() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", "").exige(201);
        long evento = listar(gestor, banda).id("$.eventos[0].id");

        var intruso = conta("GESTOR");
        banda(intruso);
        listar(intruso, banda).exige(403);
        listar(null, banda).exige(401);
        criar(intruso, banda, "SHOW", DIA, "20:00", "23:00", "").exige(403);
        responder(intruso, evento, "VOU").exige(403);
        chamar("PUT", "/eventos/" + evento, intruso, corpo("SHOW", DIA, "20:00", "23:00", "")).exige(403);
        chamar("DELETE", "/eventos/" + evento + "?avisar=false", intruso, null).exige(403);
        conflitos(intruso, banda, DIA, "20:00", "23:00").exige(403);
        assertThat(listar(gestor, banda).<List<?>>get("$.eventos")).hasSize(1);
    }

    @Test
    void repeteMudaEExcluiAsSeguintes() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        criar(gestor, banda, "ENSAIO", DIA, "19:00", "21:00", datas(DIA, DIA.plusWeeks(1), DIA.plusWeeks(2), DIA.plusWeeks(3))).exige(201);
        var agenda = listar(gestor, banda);
        assertThat(agenda.<List<?>>get("$.eventos")).hasSize(4);
        long primeiro = agenda.id("$.eventos[0].id"), segundo = agenda.id("$.eventos[1].id");
        responder(gestor, primeiro, "VOU").exige(200);
        responder(gestor, segundo, "VOU").exige(200);

        chamar("PUT", "/eventos/" + segundo + "?alcance=SEGUINTES", gestor, corpo("ENSAIO", DIA.plusDays(8), "20:00", "22:30", "")).exige(200);
        var mudou = listar(gestor, banda);
        assertThat(mudou.<List<String>>get("$.eventos[*].inicio")).containsExactly(
                DIA + "T19:00:00", DIA.plusDays(8) + "T20:00:00", DIA.plusDays(15) + "T20:00:00", DIA.plusDays(22) + "T20:00:00");
        assertThat(mudou.<String>get("$.eventos[0].minhaResposta")).isEqualTo("VOU");
        assertThat(mudou.<Object>get("$.eventos[1].minhaResposta")).isNull();

        chamar("DELETE", "/eventos/" + segundo + "?alcance=SEGUINTES&avisar=false", gestor, null).exige(204);
        assertThat(listar(gestor, banda).<List<?>>get("$.eventos")).hasSize(1);
    }

    @Test
    void mudarSoONomeDaSerieNaoMexeNoHorarioDeQuemFoiRemarcado() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        criar(gestor, banda, "ENSAIO", DIA, "19:00", "21:00", datas(DIA, DIA.plusWeeks(1))).exige(201);
        var agenda = listar(gestor, banda);
        chamar("PUT", "/eventos/" + agenda.id("$.eventos[1].id"), gestor, corpo("ENSAIO", DIA.plusWeeks(1), "15:00", "16:00", "")).exige(200);

        chamar("PUT", "/eventos/" + agenda.id("$.eventos[0].id") + "?alcance=SEGUINTES", gestor, corpo("OUTRO", DIA, "19:00", "21:00", "")).exige(200);
        var mudou = listar(gestor, banda);
        assertThat(mudou.<List<String>>get("$.eventos[*].tipo")).containsExactly("OUTRO", "OUTRO");
        assertThat(mudou.<List<String>>get("$.eventos[*].inicio")).containsExactly(DIA + "T19:00:00", DIA.plusWeeks(1) + "T15:00:00");
    }

    @Test
    void recusaDadosErrados() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        criar(gestor, banda, "SHOW", DIA, "20:00", "19:00", "").exige(400);
        criar(gestor, banda, "FESTA", DIA, "20:00", "22:00", "").exige(400);
        String longo = "{\"tipo\": \"SHOW\", \"inicio\": \"%sT20:00:00\", \"fim\": \"%sT20:00:00\"}";
        assertThat(chamar("POST", "/eventos/banda/" + banda, gestor, longo.formatted(DIA, DIA.plusDays(8))).exige(400).<String>get("$.message"))
                .isNotEqualTo(chamar("POST", "/eventos/banda/" + banda, gestor, longo.formatted(DIA, DIA.minusDays(1))).exige(400).get("$.message"));
        criar(gestor, banda, "SHOW", DIA, "20:00", "22:00", ", \"datas\": [null]").exige(400);
        criar(gestor, banda, "SHOW", DIA, "20:00", "22:00", datas(DIA.minusDays(1), DIA)).exige(400);
        criar(gestor, banda, "SHOW", DIA, "20:00", "22:00", datas(DIA, DIA.plusYears(3))).exige(400);
        criar(gestor, banda, "SHOW", DIA, "20:00", "22:00", datas(DIA.datesUntil(DIA.plusDays(161)).toArray(LocalDate[]::new))).exige(400);
        criar(gestor, banda, "SHOW", DIA, "20:00", "22:00", ", \"chegada\": \"tarde\"").exige(400);
        chamar("GET", "/eventos/banda/" + banda + "?de=2020-01-01&ate=2029-01-01", gestor, null).exige(400);
        chamar("GET", "/eventos/banda/" + banda + "?de=ontem&ate=hoje", gestor, null).exige(400);

        LocalDate ontem = LocalDate.now(EventoService.FUSO).minusDays(2);
        criar(gestor, banda, "SHOW", ontem, "20:00", "22:00", "").exige(201);
        long passado = chamar("GET", "/eventos/banda/" + banda + "?de=" + ontem + "&ate=" + ontem, gestor, null).id("$.eventos[0].id");
        responder(gestor, passado, "VOU").exige(409);
    }

    @Test
    void conflitoSoDizQuemEstaOcupado() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var outro = conta("GESTOR");
        long outraBanda = banda(outro);
        var musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        entrarNaBanda(outro, outraBanda, musico);
        criar(outro, outraBanda, "SHOW", DIA, "20:00", "23:00", "").exige(201);

        var conflito = conflitos(gestor, banda, DIA, "22:00", "23:30").exige(200);
        assertThat(conflito.<List<String>>get("$.ocupados")).containsExactly("Conta MUSICO");
        assertThat(conflito.<Boolean>get("$.mesmaBanda")).isFalse();
        assertThat(conflito.corpo()).doesNotContain("Banda Teste", "SHOW");
        assertThat(conflitos(gestor, banda, DIA, "23:00", "23:30").<List<?>>get("$.ocupados")).isEmpty();

        responder(musico, listar(outro, outraBanda).id("$.eventos[0].id"), "NAO_VOU").exige(200);
        assertThat(conflitos(gestor, banda, DIA, "22:00", "23:30").<List<?>>get("$.ocupados")).isEmpty();
    }

    @Test
    void avisaSoOsOutrosQueConfirmaramOEmail() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var verificado = conta("MUSICO");
        entrarNaBanda(gestor, banda, verificado);
        var pendente = conta("MUSICO");
        entrarNaBanda(gestor, banda, pendente);
        banco.update("UPDATE usuario SET email_verificado = false WHERE id = ?", pendente.id());

        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", "").exige(201);
        verify(emailService, never()).enviar(anyList());
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", ", \"avisar\": true").exige(201);
        var enviada = enviadas();
        assertThat(enviada).hasSize(1);
        assertThat(enviada.getFirst().usuario().getEmail()).isEqualTo(verificado.email());
        assertThat(enviada.getFirst().modelo()).isEqualTo("EVENTO_NOVO");
        assertThat(enviada.getFirst().dados()).containsEntry("evento", "Show").containsEntry("banda", "Banda Teste");
        assertThat(enviada.getFirst().dados()).containsEntry("horario", "20:00 às 23:00");
        assertThat(enviada.getFirst().link()).matches(".*/agenda/\\d+");

        // Quem desligou este e-mail continua com os outros
        chamar("PUT", "/conta/preferencias", verificado, "{\"emailsDesligados\": \"NOVO\"}").exige(200);
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", ", \"avisar\": true").exige(201);
        long show = listar(gestor, banda).id("$.eventos[0].id");
        assertThat(enviadas()).hasSize(1);
        chamar("DELETE", "/eventos/" + show + "?avisar=true", gestor, null).exige(204);
        assertThat(enviadas()).hasSize(2);
    }

    @Test
    void lembraSoQuemNaoRespondeuUmaVezPorDia() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var respondeu = conta("MUSICO");
        entrarNaBanda(gestor, banda, respondeu);
        var calado = conta("MUSICO");
        entrarNaBanda(gestor, banda, calado);
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", "").exige(201);
        long show = listar(gestor, banda).id("$.eventos[0].id");
        responder(respondeu, show, "TALVEZ").exige(200);

        chamar("POST", "/eventos/" + show + "/cobranca", calado, null).exige(403);
        chamar("POST", "/eventos/" + show + "/cobranca", gestor, null).exige(204);
        chamar("POST", "/eventos/" + show + "/cobranca", gestor, null).exige(409);
        assertThat(listar(gestor, banda).<Boolean>get("$.eventos[0].cobradoHoje")).isTrue();
        assertThat(tipos(calado)).contains("EVENTO_COBRADO");
        assertThat(tipos(respondeu)).doesNotContain("EVENTO_COBRADO");
        assertThat(tipos(gestor)).doesNotContain("EVENTO_COBRADO");
    }

    @Test
    void emailDeMudancaDizOQueEraAntes() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", ", \"local\": \"Bar\"").exige(201);
        long show = listar(gestor, banda).id("$.eventos[0].id");
        chamar("PUT", "/eventos/" + show, gestor, corpo("SHOW", DIA, "21:00", "23:00", ", \"local\": \"Bar\", \"avisar\": true")).exige(200);
        var hora = enviadas().getLast();
        assertThat(hora.modelo()).isEqualTo("EVENTO_REMARCADO");
        assertThat(hora.dados()).containsEntry("horarioAntes", "20:00 às 23:00").doesNotContainKeys("dataAntes", "localAntes");
        chamar("PUT", "/eventos/" + show, gestor, corpo("SHOW", DIA, "21:00", "23:00", ", \"local\": \"Clube\", \"avisar\": true")).exige(200);
        var local = enviadas().getLast();
        assertThat(local.modelo()).isEqualTo("EVENTO_MUDOU");
        assertThat(local.dados()).containsEntry("localAntes", "Bar").doesNotContainKeys("dataAntes", "horarioAntes");
    }

    private List<String> tipos(Conta conta) {
        return chamar("GET", "/avisos", conta, null).get("$.avisos[*].tipo");
    }

    @Test
    void excluirTiraOsAvisosQueAbririamOCompromisso() {
        var gestor = conta("GESTOR");
        var musico = conta("MUSICO");
        long banda = banda(gestor);
        entrarNaBanda(gestor, banda, musico);
        criar(gestor, banda, "SHOW", DIA, "20:00", "23:00", "").exige(201);
        criar(gestor, banda, "ENSAIO", DIA.plusDays(1), "20:00", "23:00", "").exige(201);
        long show = listar(gestor, banda).id("$.eventos[0].id");
        responder(musico, show, "VOU").exige(200);
        assertThat(tipos(gestor)).contains("PRESENCA");
        assertThat(tipos(musico)).filteredOn("EVENTO_NOVO"::equals).hasSize(2);

        chamar("DELETE", "/eventos/" + show + "?alcance=UM&avisar=false", gestor, null).exige(204);
        assertThat(tipos(gestor)).doesNotContain("PRESENCA");
        assertThat(tipos(musico)).filteredOn(t -> t.startsWith("EVENTO")).containsExactly("EVENTO_CANCELADO", "EVENTO_NOVO");
    }

    @Test
    void lembreteSaiUmaVezSo() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        confirmarEmail(gestor);
        var agora = LocalDateTime.now(EventoService.FUSO);
        criar(gestor, banda, "SHOW", agora.toLocalDate().plusDays(1), "20:00", "23:00", "").exige(201);
        long evento = eventoRepository.listar(banda, agora, agora.plusDays(3)).getFirst().getId();

        aviso.lembrar();
        aviso.lembrar();
        boolean saiu = eventoRepository.findById(evento).orElseThrow().isLembreteEnviado();
        assertThat(saiu).isEqualTo(agora.getHour() >= 9);
        if (saiu) assertThat(enviadas().stream().filter(m -> m.usuario().getEmail().equals(gestor.email()))).hasSize(1);
        assertThat(chamar("GET", "/avisos", gestor, null).<List<String>>get("$.avisos[*].tipo")).isEqualTo(saiu ? List.of("EVENTO_LEMBRETE") : List.of());
    }

    @Test
    void quemRecebeuOAvisoDeAmanhaNaoRecebeOLembreteJunto() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        entrarNaBanda(gestor, banda, conta("MUSICO"));
        LocalDate amanha = LocalDate.now(EventoService.FUSO).plusDays(1);
        criar(gestor, banda, "SHOW", amanha, "20:00", "23:00", ", \"avisar\": true").exige(201);
        criar(gestor, banda, "ENSAIO", DIA, "20:00", "23:00", ", \"avisar\": true").exige(201);
        criar(gestor, banda, "OUTRO", DIA.plusDays(1), "20:00", "23:00", "").exige(201);
        assertThat(banco.queryForList("SELECT lembrete_enviado FROM evento WHERE banda_id = ? ORDER BY inicio", Boolean.class, banda)).containsExactly(true, false, false);
    }

    @Test
    void calendarioAbreSoComOEnderecoCerto() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        criar(gestor, banda, "SHOW", LocalDate.of(DIA.getYear() + 1, 1, 15), "20:00", "23:00", ", \"titulo\": \"Baile; praça, centro\"").exige(201);
        assertThat(chamar("GET", "/calendario", gestor, null).exige(200).<Boolean>get("$.ativo")).isFalse();
        String caminho = novoEndereco(gestor);
        var ics = chamar("GET", caminho, null, null).exige(200).corpo();
        assertThat(ics).startsWith("BEGIN:VCALENDAR\r\n").contains("DTSTART:%d0115T230000Z".formatted(DIA.getYear() + 1))
                .contains("SUMMARY:Banda Teste: Baile\\; praça\\, centro\r\n");

        String novo = novoEndereco(gestor);
        chamar("GET", caminho, null, null).exige(404);
        chamar("GET", novo, null, null).exige(200);
        chamar("DELETE", "/calendario", gestor, null).exige(204);
        chamar("GET", novo, null, null).exige(404);
        chamar("GET", "/calendario", null, null).exige(401);
    }

    @Test
    void repeteNosDiasEscolhidosEAvisaQuantasSao() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        // Fora de ordem e repetida: entra uma vez só, na ordem certa
        criar(gestor, banda, "ENSAIO", DIA, "23:00", "23:30", datas(DIA.plusDays(9), DIA.plusDays(2), DIA.plusDays(2)) + ", \"avisar\": true").exige(201);
        assertThat(listar(gestor, banda).<List<String>>get("$.eventos[*].inicio")).containsExactly(DIA.plusDays(2) + "T23:00:00", DIA.plusDays(9) + "T23:00:00");
        // O lembrete automático pode mandar o de outro teste no meio deste
        assertThat(enviadas().stream().filter(m -> m.usuario().getEmail().equals(musico.email())).findFirst().orElseThrow().dados().get("extra")).startsWith("Repete: são 2 datas até ");
    }

    @Test
    void horariosDoShowVaoParaOAvisoEOCalendario() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        criar(gestor, banda, "SHOW", DIA, "21:00", "23:00", ", \"chegada\": \"18:00\", \"passagem\": \"19:30\", \"avisar\": true").exige(201);
        var agenda = listar(musico, banda);
        assertThat(agenda.<String>get("$.eventos[0].chegada")).isEqualTo("18:00:00");
        assertThat(enviadas().getFirst().dados()).containsEntry("horario", "21:00 às 23:00 (Chegada às 18:00, passagem de som às 19:30)");
        // A linha do calendário quebra em 73 bytes
        assertThat(chamar("GET", novoEndereco(musico), null, null).corpo().replace("\r\n ", "")).contains("DESCRIPTION:Chegada às 18:00\\, passagem de som às 19:30\r\n");

        long show = agenda.id("$.eventos[0].id");
        int antes = avisos(musico);
        chamar("PUT", "/eventos/" + show, gestor, corpo("SHOW", DIA, "21:00", "23:00", ", \"chegada\": \"17:00\"")).exige(200);
        assertThat(avisos(musico)).isEqualTo(antes + 1);
        // Ensaio não tem chegada
        chamar("PUT", "/eventos/" + show, gestor, corpo("ENSAIO", DIA, "21:00", "23:00", ", \"chegada\": \"17:00\"")).exige(200);
        assertThat(listar(musico, banda).<Object>get("$.eventos[0].chegada")).isNull();
    }

    private int avisos(Conta conta) {
        return banco.queryForObject("SELECT count(*) FROM aviso WHERE usuario_id = ?", Integer.class, conta.id());
    }

    private static String datas(LocalDate... dias) {
        return Stream.of(dias).map(d -> "\"" + d + "\"").collect(Collectors.joining(", ", ", \"datas\": [", "]"));
    }

    private String novoEndereco(Conta conta) {
        String endereco = chamar("POST", "/calendario", conta, null).exige(200).get("$.endereco");
        return endereco.substring(endereco.indexOf("/calendario/"));
    }

    @SuppressWarnings("unchecked")
    private List<Mensagem> enviadas() {
        ArgumentCaptor<List<Mensagem>> lotes = ArgumentCaptor.forClass(List.class);
        verify(emailService, atLeast(1)).enviar(lotes.capture());
        return lotes.getAllValues().stream().flatMap(List::stream).toList();
    }

    private void confirmarEmail(Conta conta) {
        var usuario = usuarioRepository.findById(conta.id()).orElseThrow();
        usuario.setEmailVerificado(true);
        usuarioRepository.save(usuario);
    }

    private Resposta listar(Conta conta, long banda) {
        return chamar("GET", "/eventos/banda/" + banda + "?de=" + DIA + "&ate=" + DIA.plusDays(60), conta, null);
    }

    private Resposta criar(Conta conta, long banda, String tipo, LocalDate dia, String inicio, String fim, String extra) {
        return chamar("POST", "/eventos/banda/" + banda, conta, corpo(tipo, dia, inicio, fim, extra));
    }

    private Resposta responder(Conta conta, long evento, String resposta) {
        return chamar("PUT", "/eventos/" + evento + "/presenca", conta, "{\"resposta\": \"" + resposta + "\"}");
    }

    private Resposta conflitos(Conta conta, long banda, LocalDate dia, String inicio, String fim) {
        return chamar("GET", "/eventos/banda/%d/conflitos?inicio=%sT%s&fim=%sT%s".formatted(banda, dia, inicio, dia, fim), conta, null);
    }

    private static String corpo(String tipo, LocalDate dia, String inicio, String fim, String extra) {
        return """
                {"tipo": "%s", "inicio": "%sT%s", "fim": "%sT%s"%s}""".formatted(tipo, dia, inicio, dia, fim, extra);
    }
}
