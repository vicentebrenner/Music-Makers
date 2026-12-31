package com.musicMakers.Projeto;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MusicosEVagasTest extends ApiTest {

    @Autowired
    private Environment ambiente;

    private Conta gestor;
    private Conta musico;
    private long banda;

    @BeforeEach
    void preparar() {
        gestor = conta("GESTOR");
        musico = conta("MUSICO");
        banda = banda(gestor);
        perfilDeGuitarrista(musico);
    }

    private long candidatar(long vaga, String mensagem) {
        chamar("POST", "/candidaturas", musico, """
                {"vagaId": %d, "mensagem": "%s"}""".formatted(vaga, mensagem)).exige(200);
        return chamar("GET", "/candidaturas/minhas", musico, null).exige(200).id("$[0].id");
    }

    private void perfil(Conta conta, String json) {
        chamar("POST", "/musicos/usuario/" + conta.id() + "/completo", conta, json).exige(200);
    }

    private List<String> avisos(Conta conta) {
        return chamar("GET", "/avisos", conta, null).exige(200).get("$.avisos[*].tipo");
    }

    @Test
    void vagaDizSePagaEQuandoEnsaia() {
        long comCache = vaga(gestor, banda, ", \"pagamento\": \"CACHE\", \"ensaios\": \"Terças à noite\""), semDizer = vaga(gestor, banda, "");
        var aberta = chamar("GET", "/publico/vagas/" + comCache, musico, null).exige(200);
        assertThat(aberta.<String>get("$.pagamento")).isEqualTo("CACHE");
        assertThat(aberta.<String>get("$.ensaios")).isEqualTo("Terças à noite");
        assertThat(chamar("GET", "/publico/vagas/" + semDizer, musico, null).exige(200).<String>get("$.pagamento")).isNull();
        List<Integer> achadas = chamar("GET", "/vagas?pagamento=CACHE", musico, null).exige(200).get("$.vagas[*].id");
        assertThat(achadas).contains((int) comCache).doesNotContain((int) semDizer);
        chamar("POST", "/vagas/banda/" + banda, gestor, "{\"titulo\": \"Vaga\", \"instrumento\": \"Baixo\", \"pagamento\": \"PIX\"}").exige(400);
    }

    @Test
    void musicoEscolheACorDaPagina() {
        perfil(musico, "{\"username\": \"cor%d\", \"publico\": true, \"cor\": \"MARINHO\"}".formatted(musico.id()));
        String pagina = "/publico/musicos/cor" + musico.id();
        assertThat(chamar("GET", pagina, null, null).exige(200).<String>get("$.cor")).isEqualTo("MARINHO");
        chamar("POST", "/musicos/usuario/" + musico.id() + "/completo", musico, "{\"cor\": \"#ff0000\"}").exige(400);
        perfil(musico, "{\"cor\": \"\"}");
        assertThat(chamar("GET", pagina, null, null).exige(200).<String>get("$.cor")).isNull();
    }

    @Test
    void daVagaAteEntrarNaBanda() {
        long vaga = vaga(gestor, banda, "");
        var aberta = chamar("GET", "/publico/vagas/" + vaga, musico, null).exige(200);
        assertThat(aberta.<List<String>>get("$.combina.motivos")).containsExactly("INSTRUMENTO", "CIDADE", "ESTADO", "NIVEL", "ESTILO");

        long candidatura = candidatar(vaga, "Toco há 10 anos");
        assertThat(avisos(gestor)).containsExactly("CANDIDATURA");
        var candidatos = chamar("GET", "/candidaturas/vaga/" + vaga, gestor, null).exige(200);
        assertThat(candidatos.<String>get("$[0].mensagem")).isEqualTo("Toco há 10 anos");
        assertThat(candidatos.<String>get("$[0].perfil.nome")).isEqualTo("Conta MUSICO");
        assertThat(candidatos.<Integer>get("$[0].combina.percentual")).isEqualTo(100);
        assertThat(candidatos.corpo()).doesNotContain("00000-0000", "@teste.com");
        assertThat(chamar("GET", "/vagas/banda/" + banda, gestor, null).exige(200).id("$[0].pendentes")).isEqualTo(1);

        chamar("PUT", "/candidaturas/" + candidatura + "/aprovar", gestor, null).exige(200);
        chamar("PUT", "/candidaturas/" + candidatura + "/rejeitar", gestor, null).exige(409);
        assertThat(avisos(musico)).containsExactly("CANDIDATURA_APROVADA");
        chamar("GET", "/bandas/" + banda, musico, null).exige(403);

        long convite = chamar("GET", "/convites/pendentes", musico, null).exige(200).id("$[0].id");
        chamar("PUT", "/convites/" + convite + "/aceitar", musico, null).exige(200);
        chamar("GET", "/bandas/" + banda, musico, null).exige(200);
        assertThat(avisos(gestor)).containsExactly("CONVITE_ACEITO", "CANDIDATURA");
    }

    @Test
    void vagaFechaQuandoEntramTodos() {
        long uma = vaga(gestor, banda, ""), duas = vaga(gestor, banda, ", \"quantidade\": 2"), alheia = vaga(gestor, banda, "");
        for (long vaga : List.of(uma, duas)) chamar("PUT", "/candidaturas/" + candidatar(vaga, "") + "/aprovar", gestor, null).exige(200);
        // Aprovar só manda o convite: a pessoa ainda pode recusar
        assertThat(situacao(uma)).isEqualTo("ABERTA");
        entrar(musico);
        assertThat(List.of(situacao(uma), situacao(duas), situacao(alheia))).containsExactly("PREENCHIDA", "ABERTA", "ABERTA");

        Conta outro = conta("MUSICO");
        perfilDeGuitarrista(outro);
        chamar("POST", "/candidaturas", outro, "{\"vagaId\": %d}".formatted(uma)).exige(409);
        chamar("POST", "/candidaturas", outro, "{\"vagaId\": %d}".formatted(duas)).exige(200);
        long candidatura = chamar("GET", "/candidaturas/minhas", outro, null).exige(200).id("$[0].id");
        chamar("PUT", "/candidaturas/" + candidatura + "/aprovar", gestor, null).exige(200);
        entrar(outro);
        assertThat(List.of(situacao(duas), situacao(alheia))).containsExactly("PREENCHIDA", "ABERTA");
    }

    private void entrar(Conta conta) {
        long convite = chamar("GET", "/convites/pendentes", conta, null).exige(200).id("$[0].id");
        chamar("PUT", "/convites/" + convite + "/aceitar", conta, null).exige(200);
    }

    private String situacao(long vaga) {
        return banco.queryForObject("SELECT status FROM vaga WHERE id = ?", String.class, vaga);
    }

    @Test
    void vagaNovaAvisaSoQuemPediuETocaPorPerto() {
        vaga(gestor, banda, "");
        assertThat(avisos(musico)).isEmpty();

        var longe = conta("MUSICO");
        var baixista = conta("MUSICO");
        perfil(musico, "{\"avisaVagas\": true}");
        perfil(longe, "{\"instrumentosPrincipais\": \"Guitarra\", \"estado\": \"SP\", \"avisaVagas\": true}");
        perfil(baixista, "{\"instrumentosPrincipais\": \"Baixo\", \"estado\": \"RS\", \"avisaVagas\": true}");
        vaga(gestor, banda, ", \"status\": \"PAUSADA\"");
        assertThat(avisos(musico)).isEmpty();
        long vaga = vaga(gestor, banda, "");
        vaga(gestor, banda, "");
        var aviso = chamar("GET", "/avisos", musico, null).exige(200);
        assertThat(aviso.<List<String>>get("$.avisos[*].tipo")).containsExactly("VAGA");
        assertThat(aviso.id("$.avisos[0].alvoId")).isEqualTo(vaga);
        assertThat(avisos(longe)).isEmpty();
        assertThat(avisos(baixista)).isEmpty();

        long outra = banda(gestor);
        entrarNaBanda(gestor, outra, musico);
        vaga(gestor, outra, "");
        assertThat(avisos(musico)).containsExactly("CONVITE", "VAGA");
        chamar("DELETE", "/vagas/" + vaga, gestor, null).exige(204);
        assertThat(avisos(musico)).containsExactly("CONVITE");
    }

    @Test
    void aprovarQuemJaTemConviteNaoRepete() {
        long vaga = vaga(gestor, banda, "");
        convidar(gestor, banda, musico);
        chamar("PUT", "/candidaturas/" + candidatar(vaga, "") + "/aprovar", gestor, null).exige(200);
        assertThat(chamar("GET", "/convites/pendentes", musico, null).exige(200).<List<?>>get("$")).hasSize(1);
    }

    @Test
    void desistirSoDaPropriaEEnquantoPendente() {
        long vaga = vaga(gestor, banda, "");
        long candidatura = candidatar(vaga, "");
        chamar("DELETE", "/candidaturas/" + candidatura, gestor, null).exige(403);
        chamar("DELETE", "/candidaturas/" + candidatura, musico, null).exige(204);
        assertThat(avisos(gestor)).isEmpty();

        long outra = candidatar(vaga, "");
        chamar("PUT", "/candidaturas/" + outra + "/rejeitar", gestor, null).exige(200);
        chamar("DELETE", "/candidaturas/" + outra, musico, null).exige(409);
        assertThat(avisos(musico)).containsExactly("CANDIDATURA_RECUSADA");
        assertThat(chamar("GET", "/convites/pendentes", musico, null).<List<?>>get("$")).isEmpty();
    }

    @Test
    void contatoSoApareceDepoisDeAprovarEParaQuemFoiAvisado() {
        long vaga = vaga(gestor, banda, "");
        long candidatura = chamar("POST", "/candidaturas", musico, "{\"vagaId\": %d, \"mostraContato\": true}".formatted(vaga)).exige(200).status() == 200
                ? chamar("GET", "/candidaturas/minhas", musico, null).id("$[0].id") : 0;
        assertThat(chamar("GET", "/candidaturas/vaga/" + vaga, gestor, null).exige(200).corpo()).doesNotContain("00000-0000", musico.email());
        assertThat(chamar("GET", "/vagas/banda/" + banda, gestor, null).exige(200).<List<?>>get("$[0].candidatos")).hasSize(1);
        chamar("PUT", "/candidaturas/" + candidatura + "/aprovar", gestor, null).exige(200);
        assertThat(chamar("GET", "/candidaturas/vaga/" + vaga, gestor, null).exige(200).corpo()).contains("00000-0000", musico.email());

        // Quem se candidatou antes do aviso não tem o contato mostrado
        banco.update("UPDATE candidatura SET mostra_contato = false WHERE id = ?", candidatura);
        assertThat(chamar("GET", "/candidaturas/vaga/" + vaga, gestor, null).exige(200).corpo()).doesNotContain("00000-0000", musico.email());
    }

    @Test
    void buscaPoeNaFrenteAVagaQueMaisCombina() {
        String estilo = "estilo" + banda;
        chamar("PUT", "/bandas/" + banda, gestor, "{\"generoMusical\": \"" + estilo + "\"}").exige(200);
        long combina = vaga(gestor, banda, "");
        long nova = chamar("POST", "/vagas/banda/" + banda, gestor, "{\"titulo\": \"Baterista\", \"instrumento\": \"Bateria\", \"cidade\": \"Natal\", \"estado\": \"RN\"}").exige(200).id("$.id");
        assertThat(achadas("/vagas?estilo=" + estilo)).containsExactly((int) combina, (int) nova);
        assertThat(achadas("/vagas?estado=RN&estilo=" + estilo)).containsExactly((int) nova);
    }

    @Test
    void cadaUmApagaSoOsPropriosAvisos() {
        long vaga = vaga(gestor, banda, "");
        candidatar(vaga, "Oi");
        long aviso = chamar("GET", "/avisos", gestor, null).id("$.avisos[0].id");
        assertThat(chamar("GET", "/avisos", gestor, null).id("$.avisos[0].pessoaId")).isEqualTo(musico.id());
        chamar("DELETE", "/avisos/" + aviso, musico, null).exige(200);
        chamar("DELETE", "/avisos", musico, null).exige(200);
        assertThat(avisos(gestor)).hasSize(1);
        chamar("DELETE", "/avisos/" + aviso, gestor, null).exige(200);
        assertThat(avisos(gestor)).isEmpty();
        chamar("DELETE", "/avisos", null, null).exige(401);
    }

    @Test
    void quemNaoPodeSeCandidatar() {
        long vaga = vaga(gestor, banda, "");
        String json = "{\"vagaId\": %d}".formatted(vaga);
        chamar("POST", "/candidaturas", conta("MUSICO"), json).exige(409);
        chamar("POST", "/candidaturas", null, json).exige(401);
        entrarNaBanda(gestor, banda, musico);
        chamar("POST", "/candidaturas", musico, json).exige(409);
    }

    @Test
    void filtrosDeVaga() {
        String cidade = "São Teste" + banda;
        long vaga = chamar("POST", "/vagas/banda/" + banda, gestor, """
                {"titulo": "Baixista", "instrumento": "Baixo", "cidade": "%s", "nivel": "Avançado"}""".formatted(cidade)).exige(200).id("$.id");
        String filtro = "/vagas?cidade=sao%20teste" + banda;
        assertThat(achadas(filtro)).containsExactly((int) vaga);
        assertThat(achadas(filtro + "&instrumento=Baixo&nivel=Avan%C3%A7ado&estilo=ROCK")).containsExactly((int) vaga);
        assertThat(achadas(filtro + "&instrumento=Bateria")).isEmpty();
        assertThat(achadas(filtro + "&nivel=Iniciante")).isEmpty();
        assertThat(achadas(filtro + "&estilo=samba")).isEmpty();
        assertThat(achadas(filtro + "&pagina=1")).isEmpty();
        // A da própria banda não aparece na busca
        assertThat(chamar("GET", filtro, gestor, null).exige(200).<List<Integer>>get("$.vagas[*].id")).isEmpty();
    }

    private List<Integer> achadas(String caminho) {
        return chamar("GET", caminho, musico, null).exige(200).get("$.vagas[*].id");
    }

    @Test
    void vagaAbertaEPublicaEFechadaSome() {
        long vaga = vaga(gestor, banda, "");
        var visita = chamar("GET", "/publico/vagas/" + vaga, null, null).exige(200);
        assertThat(visita.<Object>get("$.combina")).isNull();
        assertThat(visita.<Object>get("$.pendentes")).isNull();

        chamar("PUT", "/vagas/" + vaga, gestor, """
                {"titulo": "Guitarrista", "instrumento": "Guitarra", "status": "PREENCHIDA"}""").exige(200);
        chamar("GET", "/publico/vagas/" + vaga, null, null).exige(404);
        chamar("GET", "/publico/vagas/" + vaga, musico, null).exige(404);
        chamar("GET", "/publico/vagas/" + vaga, gestor, null).exige(200);
    }

    @Test
    void perfilComecaEscondidoEContatoSoParaQuemTemConta() {
        String usuario = "ana_" + musico.id();
        perfil(musico, """
                {"username": "%s"}""".formatted(usuario.toUpperCase()));
        chamar("GET", "/publico/musicos/" + usuario, null, null).exige(404);
        chamar("GET", "/publico/musicos/" + usuario, gestor, null).exige(404);
        chamar("GET", "/publico/musicos/" + usuario, musico, null).exige(200);

        perfil(musico, """
                {"publico": true, "linkVideos": "https://youtu.be/abc\\n\\nhttps://youtu.be/def"}""");
        var visita = chamar("GET", "/publico/musicos/" + usuario, null, null).exige(200);
        assertThat(visita.<List<String>>get("$.instrumentos")).containsExactly("Violão", "Guitarra");
        assertThat(visita.<List<String>>get("$.videos")).hasSize(2);
        assertThat(visita.corpo()).doesNotContain("00000-0000", "@teste.com");
        assertThat(chamar("GET", "/publico/musicos/" + usuario, gestor, null).corpo()).doesNotContain("00000-0000", "@teste.com");

        perfil(musico, """
                {"mostraWhatsapp": true, "mostraEmail": true}""");
        assertThat(chamar("GET", "/publico/musicos/" + usuario, null, null).corpo()).doesNotContain("00000-0000", "@teste.com");
        assertThat(chamar("GET", "/publico/musicos/" + usuario, gestor, null).corpo()).contains("00000-0000", musico.email());
    }

    @Test
    void perfilRecusaEnderecoELinkRuins() {
        String caminho = "/musicos/usuario/" + musico.id() + "/completo";
        for (String json : new String[]{"{\"publico\": true}", "{\"username\": \"ana lima\"}", "{\"username\": \"../x\"}",
                "{\"linkVideos\": \"javascript:alert(1)\"}", "{\"linkVideos\": \"%s\"}".formatted("https://a.b/c\\n".repeat(3) + "x")}) {
            chamar("POST", caminho, musico, json).exige(400);
        }
        perfil(musico, "{\"username\": \"dono_%d\"}".formatted(musico.id()));
        chamar("POST", "/musicos/usuario/" + gestor.id() + "/completo", gestor, "{\"username\": \"DONO_%d\"}".formatted(musico.id())).exige(409);
    }

    @Test
    void paginaDaBanda() {
        entrarNaBanda(gestor, banda, musico);
        String endereco = "banda-" + banda;
        chamar("PUT", "/bandas/" + banda, gestor, "{\"publica\": true}").exige(400);
        chamar("PUT", "/bandas/" + banda, gestor, "{\"endereco\": \"%s\"}".formatted(endereco)).exige(200);
        chamar("GET", "/publico/bandas/" + endereco, null, null).exige(404);
        chamar("GET", "/publico/bandas/" + endereco, conta("GESTOR"), null).exige(404);
        chamar("GET", "/publico/bandas/" + endereco, musico, null).exige(200);

        chamar("PUT", "/bandas/" + banda, gestor, "{\"publica\": true}").exige(200);
        show("Festa fechada", false);
        show("Praça aberta", true);
        var pagina = chamar("GET", "/publico/bandas/" + endereco, null, null).exige(200);
        assertThat(pagina.<List<String>>get("$.shows[*].titulo")).containsExactly("Praça aberta");
        assertThat(pagina.<List<String>>get("$.integrantes[*].nome")).containsExactly("Conta", "Conta");
        assertThat(pagina.corpo()).doesNotContain("@teste.com", "MUSICO");

        var outra = conta("GESTOR");
        chamar("PUT", "/bandas/" + banda(outra), outra, "{\"endereco\": \"%s\"}".formatted(endereco)).exige(409);
        chamar("PUT", "/bandas/" + banda, musico, "{\"publica\": false}").exige(403);
    }

    @Test
    void corDaBanda() {
        String endereco = "cor-" + banda, caminho = "/bandas/" + banda;
        chamar("PUT", caminho, gestor, "{\"endereco\": \"%s\", \"publica\": true, \"cor\": \"VERDE\"}".formatted(endereco)).exige(200);
        assertThat(chamar("GET", "/publico/bandas/" + endereco, null, null).<String>get("$.cor")).isEqualTo("VERDE");
        assertThat(chamar("GET", "/painel?banda=" + banda, gestor, null).<String>get("$.banda.cor")).isEqualTo("VERDE");
        chamar("PUT", caminho, gestor, "{\"cor\": \"red;}\"}").exige(400);
        chamar("PUT", caminho, musico, "{\"cor\": \"AZUL\"}").exige(403);
        chamar("PUT", caminho, gestor, "{\"cor\": \"\"}").exige(200);
        assertThat(chamar("GET", "/publico/bandas/" + endereco, null, null).<String>get("$.cor")).isNull();
    }

    private void show(String titulo, boolean publico) {
        var inicio = LocalDateTime.now().plusDays(5).withNano(0);
        chamar("POST", "/eventos/banda/" + banda, gestor, """
                {"tipo": "SHOW", "titulo": "%s", "inicio": "%s", "fim": "%s", "publico": %b}""".formatted(titulo, inicio, inicio.plusHours(2), publico));
    }

    @Test
    void compativeisNaoMostramPerfilDesligado() {
        perfil(musico, """
                {"biografia": "Texto particular", "mostraEmail": true}""");
        long vaga = vaga(gestor, banda, "");
        String filtro = "$[?(@.usuarioId == %d)]".formatted(musico.id());
        var lista = chamar("GET", "/vagas/" + vaga + "/compativeis", gestor, null).exige(200);
        assertThat(lista.<List<?>>get(filtro)).hasSize(1);
        assertThat(lista.corpo()).doesNotContain("Texto particular", musico.email());

        convidar(gestor, banda, musico);
        List<Boolean> convidado = chamar("GET", "/vagas/" + vaga + "/compativeis", gestor, null).get(filtro + ".convidado");
        assertThat(convidado).containsExactly(true);
        candidatar(vaga, "");
        assertThat(chamar("GET", "/vagas/" + vaga + "/compativeis", gestor, null).<List<?>>get(filtro)).isEmpty();
    }

    @Test
    void avisosDaAgendaELeitura() {
        entrarNaBanda(gestor, banda, musico);
        show("Baile", false);
        long evento = chamar("GET", "/avisos", musico, null).exige(200).id("$.avisos[0].alvoId");
        assertThat(avisos(musico)).containsExactly("EVENTO_NOVO", "CONVITE");
        for (String resposta : new String[]{"VOU", "TALVEZ", "NAO_VOU"}) {
            chamar("PUT", "/eventos/" + evento + "/presenca", musico, "{\"resposta\": \"%s\"}".formatted(resposta)).exige(200);
        }
        var doGestor = chamar("GET", "/avisos", gestor, null).exige(200);
        assertThat(doGestor.<List<String>>get("$.avisos[*].tipo")).containsExactly("PRESENCA", "CONVITE_ACEITO");
        assertThat(doGestor.<String>get("$.avisos[0].resposta")).isEqualTo("NAO_VOU");
        assertThat(doGestor.id("$.naoLidos")).isEqualTo(2);

        chamar("PUT", "/avisos/lidos?ate=" + doGestor.id("$.avisos[0].id"), gestor, null).exige(200);
        assertThat(chamar("GET", "/avisos", gestor, null).id("$.naoLidos")).isZero();
        assertThat(chamar("GET", "/avisos", musico, null).id("$.naoLidos")).isEqualTo(2);
        chamar("GET", "/avisos", null, null).exige(401);
    }

    @Test
    void linkCompartilhadoLevaTituloSemAbrirBrecha() throws Exception {
        long vaga = chamar("POST", "/vagas/banda/" + banda, gestor, """
                {"titulo": "<script>$1", "instrumento": "Baixo"}""").exige(200).id("$.id");
        var pagina = abrir("/v/" + vaga);
        assertThat(pagina.statusCode()).isEqualTo(200);
        assertThat(pagina.body()).contains("<title>&lt;script&gt;$1 · Banda Teste | Music Makers</title>", "og:title\" content=\"&lt;script&gt;$1", "/compartilhar.jpg")
                .doesNotContain("<script>$1");
        assertThat(pagina.headers().firstValue("X-Robots-Tag")).hasValue("all");
        String convite = chamar("POST", "/convites/link/" + banda, gestor, null).exige(200).get("$.token");
        assertThat(abrir("/c/" + convite).headers().firstValue("X-Robots-Tag")).hasValue("noindex");
        assertThat(abrir("/v/999999").statusCode()).isEqualTo(404);
        assertThat(abrir("/m/nao-existe").body()).contains("<title>site</title>");
    }

    private HttpResponse<String> abrir(String caminho) throws Exception {
        var uri = URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + caminho);
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(uri).build(), BodyHandlers.ofString());
    }
}
