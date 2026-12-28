package com.musicMakers.Projeto;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class ConviteEFotoTest extends ApiTest {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};

    @Autowired
    private Environment ambiente;

    @Test
    void quemTemOLinkEntraNaBandaUmaVez() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        assertThat(chamar("GET", "/convites/link/" + banda, gestor, null).exige(200).<Object>get("$.token")).isNull();
        String token = criarLink(gestor, banda);
        assertThat(chamar("GET", "/convites/link/" + banda, gestor, null).<String>get("$.token")).isEqualTo(token);
        assertThat(chamar("GET", "/bandas/" + banda, gestor, null).exige(200).corpo()).doesNotContain(token);

        var aberto = chamar("GET", "/publico/convites/" + token, null, null).exige(200);
        assertThat(aberto.<String>get("$.banda")).isEqualTo("Banda Teste");
        assertThat(aberto.<Boolean>get("$.jaParticipa")).isFalse();
        assertThat(aberto.<String>get("$.convidou")).isNotBlank();
        assertThat(aberto.<String>get("$.expiraEm")).isNotBlank();
        entrarPeloLink(null, token).exige(401);

        // Conta nova, sem perfil nem banda, e com um convite direto esperando
        var ana = conta("MUSICO");
        convidar(gestor, banda, ana);
        assertThat(entrarPeloLink(ana, token).exige(200).id("$.bandaId")).isEqualTo(banda);
        assertThat(chamar("GET", "/sessao", ana, null).<Boolean>get("$.pronto")).isTrue();
        assertThat(chamar("GET", "/convites/pendentes", ana, null).<List<?>>get("$")).isEmpty();
        assertThat(chamar("GET", "/bandas", ana, null).<Boolean>get("$[0].gestor")).isFalse();
        chamar("GET", "/financeiro/banda/" + banda, ana, null).exige(403);
        assertThat(chamar("GET", "/avisos", gestor, null).<List<String>>get("$.avisos[*].tipo")).contains("CONVITE_ACEITO");
        entrarPeloLink(ana, token).exige(409);
        assertThat(chamar("GET", "/publico/convites/" + token, ana, null).<Boolean>get("$.jaParticipa")).isTrue();
    }

    @Test
    void linkTrocadoDesligadoOuVencidoNaoEntra() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var leo = conta("MUSICO");
        String antigo = criarLink(gestor, banda), novo = criarLink(gestor, banda);
        entrarPeloLink(leo, antigo).exige(404);
        chamar("DELETE", "/convites/link/" + banda, gestor, null).exige(200);
        entrarPeloLink(leo, novo).exige(404);
        chamar("GET", "/publico/convites/" + novo, null, null).exige(404);

        String vencido = criarLink(gestor, banda);
        banco.update("UPDATE banda SET convite_expira = now() - interval '1 minute' WHERE id = ?", banda);
        entrarPeloLink(leo, vencido).exige(404);
        assertThat(chamar("GET", "/convites/link/" + banda, gestor, null).<Object>get("$.token")).isNull();

        // Quem foi tirado da banda não volta pelo mesmo link
        String token = criarLink(gestor, banda);
        entrarPeloLink(leo, token).exige(200);
        long membro = banco.queryForObject("SELECT id FROM membro_banda WHERE usuario_id = ?", Long.class, leo.id());
        chamar("DELETE", "/bandas/membros/" + membro, gestor, null).exige(204);
        entrarPeloLink(leo, token).exige(404);
    }

    @Test
    void soGestorMexeNoLinkEDoisToquesNaoDuplicam() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        var leo = conta("MUSICO");
        String token = criarLink(gestor, banda);
        var entradas = Stream.of(1, 2, 3).map(i -> CompletableFuture.supplyAsync(() -> entrarPeloLink(leo, token).status())).toList();
        assertThat(entradas.stream().map(CompletableFuture::join)).containsOnlyOnce(200).containsOnly(200, 409);
        for (var quem : List.of(leo, conta("GESTOR"))) {
            for (String metodo : List.of("GET", "POST", "DELETE")) chamar(metodo, "/convites/link/" + banda, quem, null).exige(403);
        }
    }

    @Test
    void fotoTrocaApagaESegueQuemPodeVer() throws Exception {
        var gestor = conta("GESTOR");
        long banda = banda(gestor);
        assertThat(enviar("/fotos/minha", gestor, JPEG)).isEqualTo(200);
        String primeira = foto(gestor);
        assertThat(abrir(primeira).body()).isEqualTo(JPEG);
        assertThat(abrir(primeira).headers().firstValue("Content-Type")).hasValue("image/jpeg");
        assertThat(abrir(primeira).headers().firstValue("Cache-Control")).hasValueSatisfying(v -> assertThat(v).contains("private").doesNotContain("no-store"));
        assertThat(enviar("/fotos/minha", gestor, JPEG)).isEqualTo(200);
        assertThat(abrir(primeira).statusCode()).isEqualTo(404);
        assertThat(chamar("GET", "/bandas/" + banda + "/membros", gestor, null).<String>get("$[0].foto")).isEqualTo(foto(gestor));

        assertThat(enviar("/fotos/minha", gestor, "<svg onload=alert(1)>".getBytes())).isEqualTo(400);
        assertThat(enviar("/fotos/minha", gestor, java.util.Arrays.copyOf(JPEG, 300 * 1024 + 1))).isEqualTo(400);
        assertThat(enviar("/fotos/minha", null, JPEG)).isEqualTo(401);

        // Na página da banda, quem não ligou a própria página aparece sem foto
        chamar("PUT", "/bandas/" + banda, gestor, "{\"publica\": true, \"endereco\": \"banda-%d\"}".formatted(banda)).exige(200);
        assertThat(enviar("/fotos/banda/" + banda, gestor, JPEG)).isEqualTo(200);
        var publica = chamar("GET", "/publico/bandas/banda-" + banda, null, null).exige(200);
        String daBanda = publica.get("$.foto");
        assertThat(abrir(daBanda).statusCode()).isEqualTo(200);
        assertThat(publica.<Object>get("$.integrantes[0].foto")).isNull();

        var leo = conta("MUSICO");
        entrarNaBanda(gestor, banda, leo);
        assertThat(enviar("/fotos/banda/" + banda, leo, JPEG)).isEqualTo(403);
        chamar("DELETE", "/fotos/banda/" + banda, leo, null).exige(403);
        chamar("DELETE", "/fotos/minha", gestor, null).exige(200);
        assertThat(foto(gestor)).isNull();
        chamar("DELETE", "/bandas/" + banda, gestor, null).exige(204);
        assertThat(abrir(daBanda).statusCode()).isEqualTo(404);
    }

    private String criarLink(Conta gestor, long banda) {
        return chamar("POST", "/convites/link/" + banda, gestor, null).exige(200).get("$.token");
    }

    private Resposta entrarPeloLink(Conta conta, String token) {
        return chamar("POST", "/convites/link/" + token + "/entrar", conta, null);
    }

    private String foto(Conta conta) {
        return chamar("GET", "/sessao", conta, null).exige(200).get("$.foto");
    }

    private int enviar(String caminho, Conta conta, byte[] foto) throws Exception {
        var pedido = HttpRequest.newBuilder(uri(caminho)).header("Content-Type", "image/jpeg").PUT(BodyPublishers.ofByteArray(foto));
        if (conta != null) pedido.header("Cookie", "sessao=" + conta.token());
        return HttpClient.newHttpClient().send(pedido.build(), BodyHandlers.discarding()).statusCode();
    }

    private HttpResponse<byte[]> abrir(String chave) throws Exception {
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(uri("/publico/fotos/" + chave + ".jpg")).build(), BodyHandlers.ofByteArray());
    }

    private URI uri(String caminho) {
        return URI.create("http://localhost:" + ambiente.getProperty("local.server.port") + "/api" + caminho);
    }
}
