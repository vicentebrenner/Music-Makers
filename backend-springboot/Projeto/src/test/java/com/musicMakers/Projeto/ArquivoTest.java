package com.musicMakers.Projeto;

import com.musicMakers.Projeto.repository.ArquivoRepository;
import com.musicMakers.Projeto.service.ArquivoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

// Usa um servidor S3 de verdade: a assinatura dos endereços é conferida por ele.
class ArquivoTest extends ApiTest {

    private static final String PDF = "%PDF-1.7 partitura de teste";
    private static final GenericContainer<?> S3 = new GenericContainer<>("versity/versitygw:v1.12.0")
            .withEnv("ROOT_ACCESS_KEY", "teste").withEnv("ROOT_SECRET_KEY", "segredo-de-teste").withExposedPorts(9100)
            .withCreateContainerCmdModifier(c -> c.withEntrypoint("/bin/sh", "-c", "mkdir -p /dados/arquivos && exec versitygw --port :9100 posix /dados"));

    @Autowired
    private ArquivoRepository arquivoRepository;
    @Autowired
    private ArquivoService arquivoService;

    @DynamicPropertySource
    static void armazenamento(DynamicPropertyRegistry registro) {
        S3.start();
        registro.add("s3.url", () -> "http://" + S3.getHost() + ":" + S3.getMappedPort(9100));
        registro.add("s3.chave", () -> "teste");
        registro.add("s3.segredo", () -> "segredo-de-teste");
    }

    @Test
    void enviaAbreEApaga() throws Exception {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), musica = musica(gestor, banda);
        var novo = criar(gestor, "PARTITURA", musica, "application/pdf", PDF.length()).exige(201);
        long id = novo.id("$.id");
        chamar("GET", "/arquivos/" + id, gestor, null).exige(404);
        chamar("PUT", "/arquivos/" + id + "/pronto", gestor, null).exige(400);

        assertThat(enviar(novo.get("$.url"), "text/html", PDF)).isEqualTo(403);
        assertThat(enviar(novo.get("$.url"), "application/pdf", PDF + " maior")).isEqualTo(403);
        assertThat(enviar(novo.get("$.url"), "application/pdf", PDF)).isEqualTo(200);
        chamar("PUT", "/arquivos/" + id + "/pronto", gestor, null).exige(200);

        assertThat(chamar("GET", "/musicas/banda/" + banda, gestor, null).exige(200).<String>get("$[0].arquivos[0].nome")).isEqualTo("Águas de março.pdf");
        String url = chamar("GET", "/arquivos/" + id, gestor, null).exige(200).get("$.url");
        assertThat(url).contains("/Aguas-de-marco.pdf?");
        var aberto = baixar(url);
        assertThat(aberto.body()).isEqualTo(PDF);
        assertThat(aberto.headers().firstValue("Content-Type")).hasValue("application/pdf");
        assertThat(baixar(url.substring(0, url.indexOf('?'))).statusCode()).isEqualTo(403);
        assertThat(baixar(url.replaceFirst(".$", url.endsWith("0") ? "1" : "0")).statusCode()).isEqualTo(403);

        chamar("DELETE", "/arquivos/" + id, gestor, null).exige(204);
        chamar("GET", "/arquivos/" + id, gestor, null).exige(404);
        arquivoService.limpar();
        assertThat(arquivoRepository.findById(id)).isEmpty();
        assertThat(baixar(url).statusCode()).isEqualTo(404);
    }

    @Test
    void excluirABandaLimpaOsArquivos() throws Exception {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), lancamento = lancamento(gestor, banda);
        var novo = criar(gestor, "COMPROVANTE", lancamento, "image/png", 9).exige(201);
        assertThat(enviar(novo.get("$.url"), "image/png", "<html>123")).isEqualTo(200);
        chamar("PUT", "/arquivos/" + novo.id("$.id") + "/pronto", gestor, null).exige(400);
        chamar("DELETE", "/bandas/" + banda, gestor, null).exige(204);
        arquivoService.limpar();
        assertThat(arquivoRepository.findById(novo.id("$.id"))).isEmpty();
    }

    @Test
    void audioTemFormatoELimiteProprios() throws Exception {
        var gestor = conta("GESTOR");
        long musica = musica(gestor, banda(gestor));
        criar(gestor, "AUDIO", musica, "audio/mpeg", 15 * 1024 * 1024).exige(201);
        criar(gestor, "AUDIO", musica, "audio/mpeg", 15 * 1024 * 1024 + 1).exige(400);
        criar(gestor, "AUDIO", musica, "video/mp4", 20).exige(400);
        criar(gestor, "AUDIO", musica, "application/pdf", 20).exige(400);
        criar(gestor, "CIFRA", musica, "audio/mpeg", 20).exige(400);
        for (String[] caso : new String[][]{{"audio/mpeg", "ID3 audio de teste", "200"}, {"audio/mp4", "0000ftypM4A teste", "200"}, {"audio/mpeg", "<html>audio falso", "400"}, {"audio/mp4", "<html>audio falso", "400"},
                {"audio/wav", "RIFF0000WAVEfmt ", "200"}, {"audio/ogg", "OggS0000000000", "200"}, {"audio/flac", "fLaC0000000000", "200"}, {"audio/aac", "ADIF0000000000", "200"},
                {"audio/wav", "RIFF0000WEBPVP8 ", "400"}, {"audio/ogg", "<html>audio falso", "400"}, {"audio/flac", "<html>audio falso", "400"}, {"audio/aac", "<html>audio falso", "400"}}) {
            var novo = criar(gestor, "AUDIO", musica, caso[0], caso[1].length()).exige(201);
            assertThat(enviar(novo.get("$.url"), caso[0], caso[1])).isEqualTo(200);
            chamar("PUT", "/arquivos/" + novo.id("$.id") + "/pronto", gestor, null).exige(Integer.parseInt(caso[2]));
            chamar("GET", "/arquivos/" + novo.id("$.id") + "/conteudo", gestor, null).exige(caso[2].equals("200") ? 302 : 404);
            chamar("GET", "/arquivos/" + novo.id("$.id") + "/conteudo", conta("MUSICO"), null).exige(403);
        }
    }

    @Test
    void soQuemTemOModuloChegaNoArquivo() {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), musica = musica(gestor, banda), lancamento = lancamento(gestor, banda);
        var musico = conta("MUSICO");
        permitir(gestor, entrarNaBanda(gestor, banda, musico), "repertorio");
        var intruso = conta("GESTOR");
        banda(intruso);

        long partitura = criar(musico, "CIFRA", musica, "application/pdf", 20).exige(201).id("$.id");
        long comprovante = criar(gestor, "COMPROVANTE", lancamento, "image/jpeg", 20).exige(201).id("$.id");
        criar(musico, "COMPROVANTE", lancamento, "image/jpeg", 20).exige(403);
        criar(intruso, "CIFRA", musica, "application/pdf", 20).exige(403);
        criar(null, "CIFRA", musica, "application/pdf", 20).exige(401);
        for (var par : new Object[][]{{musico, comprovante}, {intruso, partitura}, {intruso, comprovante}}) {
            var conta = (Conta) par[0];
            chamar("GET", "/arquivos/" + par[1], conta, null).exige(403);
            chamar("PUT", "/arquivos/" + par[1] + "/pronto", conta, null).exige(403);
            chamar("DELETE", "/arquivos/" + par[1], conta, null).exige(403);
        }
        criar(gestor, "CIFRA", musica, "text/html", 20).exige(400);
        criar(gestor, "CIFRA", musica, "application/pdf", 0).exige(400);
        criar(gestor, "CIFRA", musica, "application/pdf", 10 * 1024 * 1024 + 1).exige(400);
        for (int i = 0; i < 19; i++) criar(gestor, "LETRA", musica, "application/pdf", 20).exige(201);
        criar(gestor, "LETRA", musica, "application/pdf", 20).exige(409);
    }

    @Test
    void quemTocaAbreOArquivoDoSetlistMasNaoMexe() throws Exception {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), doShow = musica(gestor, banda), fora = musica(gestor, banda), lancamento = lancamento(gestor, banda);
        var musico = conta("MUSICO");
        entrarNaBanda(gestor, banda, musico);
        long cifra = pronto(gestor, "CIFRA", doShow), deFora = pronto(gestor, "CIFRA", fora), comprovante = pronto(gestor, "COMPROVANTE", lancamento);
        chamar("GET", "/arquivos/" + cifra, musico, null).exige(403);
        chamar("POST", "/eventos/banda/" + banda, gestor, """
                {"tipo": "SHOW", "titulo": "Baile", "inicio": "2030-01-10T21:00", "fim": "2030-01-10T23:00"}""").exige(201);
        long show = chamar("GET", "/eventos/banda/" + banda + "?de=2030-01-10&ate=2030-01-10", gestor, null).exige(200).id("$.eventos[0].id");
        chamar("PUT", "/eventos/" + show + "/setlist", gestor, "{\"musicas\": [" + doShow + "]}").exige(200);

        assertThat(chamar("GET", "/eventos/" + show + "/setlist", musico, null).exige(200).id("$.musicas[0].arquivos[0].id")).isEqualTo(cifra);
        chamar("GET", "/arquivos/" + cifra, musico, null).exige(200);
        chamar("GET", "/arquivos/" + cifra + "/conteudo", musico, null).exige(302);
        chamar("DELETE", "/arquivos/" + cifra, musico, null).exige(403);
        criar(musico, "CIFRA", doShow, "application/pdf", 20).exige(403);
        chamar("GET", "/arquivos/" + deFora, musico, null).exige(403);
        chamar("GET", "/arquivos/" + comprovante, musico, null).exige(403);
        var intruso = conta("GESTOR");
        banda(intruso);
        chamar("GET", "/arquivos/" + cifra, intruso, null).exige(403);
    }

    private long pronto(Conta conta, String tipo, long dono) {
        long id = criar(conta, tipo, dono, "application/pdf", 20).exige(201).id("$.id");
        // Só o acesso importa aqui: o envio de verdade já é testado
        banco.update("UPDATE arquivo SET pronto = true WHERE id = ?", id);
        return id;
    }

    @Test
    void cadaUmSabeQualArquivoEDoSeuInstrumento() throws Exception {
        var gestor = conta("GESTOR");
        long banda = banda(gestor), musica = musica(gestor, banda), lancamento = lancamento(gestor, banda);
        var violao = conta("MUSICO");
        perfilDeGuitarrista(violao);
        permitir(gestor, entrarNaBanda(gestor, banda, violao), "repertorio");
        var gil = conta("MUSICO");
        long membroGil = entrarNaBanda(gestor, banda, gil);
        chamar("PUT", "/bandas/membros/" + membroGil, gestor, """
                {"funcao": "gaita e voz", "gestor": false, "permissoes": {"repertorio": true}}""").exige(200);

        anexar(gestor, "CIFRA", musica, "Violão");
        anexar(gestor, "PARTITURA", musica, "Gaita");
        anexar(gestor, "LETRA", musica, " ");
        assertThat(meus(violao, banda)).containsExactly("Violão", null);
        assertThat(meus(gil, banda)).containsExactly("Gaita", null);
        assertThat(meus(gestor, banda)).containsExactly((String) null);

        long comprovante = anexar(gestor, "COMPROVANTE", lancamento, "Violão");
        assertThat(arquivoRepository.findById(comprovante).orElseThrow().getInstrumento()).isNull();
    }

    private long anexar(Conta conta, String tipo, long dono, String instrumento) throws Exception {
        var novo = chamar("POST", "/arquivos", conta, """
                {"tipo": "%s", "donoId": %d, "nome": "a.pdf", "formato": "application/pdf", "tamanho": %d, "instrumento": "%s"}""".formatted(tipo, dono, PDF.length(), instrumento)).exige(201);
        assertThat(enviar(novo.get("$.url"), "application/pdf", PDF)).isEqualTo(200);
        chamar("PUT", "/arquivos/" + novo.id("$.id") + "/pronto", conta, null).exige(200);
        return novo.id("$.id");
    }

    private List<String> meus(Conta conta, long banda) {
        return chamar("GET", "/musicas/banda/" + banda, conta, null).exige(200).get("$[0].arquivos[?(@.meu == true)].instrumento");
    }

    private Resposta criar(Conta conta, String tipo, long dono, String formato, long tamanho) {
        return chamar("POST", "/arquivos", conta, """
                {"tipo": "%s", "donoId": %d, "nome": "Águas de março.pdf", "formato": "%s", "tamanho": %d}""".formatted(tipo, dono, formato, tamanho));
    }

    private static int enviar(String url, String formato, String corpo) throws Exception {
        var pedido = HttpRequest.newBuilder(URI.create(url)).header("Content-Type", formato).PUT(BodyPublishers.ofString(corpo)).build();
        return HttpClient.newHttpClient().send(pedido, BodyHandlers.discarding()).statusCode();
    }

    private static java.net.http.HttpResponse<String> baixar(String url) throws Exception {
        return HttpClient.newHttpClient().send(HttpRequest.newBuilder(URI.create(url)).build(), BodyHandlers.ofString());
    }
}
