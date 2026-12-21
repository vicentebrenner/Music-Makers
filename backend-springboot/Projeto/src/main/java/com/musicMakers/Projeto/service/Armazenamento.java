package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.exception.ApiException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse.BodyHandlers;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

// Bucket privado em qualquer serviço que fale S3 (Supabase, Cloudflare R2). Todo acesso é por endereço assinado (AWS SigV4).
@Slf4j
@Component
public class Armazenamento {

    private static final DateTimeFormatter MOMENTO = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'").withZone(ZoneOffset.UTC);

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final String url, bucket, regiao, chaveAcesso, segredo;

    public Armazenamento(@Value("${s3.url}") String url, @Value("${s3.bucket}") String bucket, @Value("${s3.regiao}") String regiao,
                         @Value("${s3.chave}") String chaveAcesso, @Value("${s3.segredo}") String segredo) {
        this.url = url.replaceFirst("/+$", "");
        this.bucket = bucket;
        this.regiao = regiao;
        this.chaveAcesso = chaveAcesso;
        this.segredo = segredo;
    }

    public boolean ligado() {
        return !url.isBlank();
    }

    // O tipo e o tamanho entram na assinatura: outro arquivo não passa por este endereço.
    public String linkDeEnvio(String chave, String formato, long tamanho) {
        return assinar("PUT", chave, Duration.ofMinutes(10), Map.of("content-type", formato, "content-length", String.valueOf(tamanho)));
    }

    public String linkDeLeitura(String chave) {
        return assinar("GET", chave, Duration.ofMinutes(5), Map.of());
    }

    // Os primeiros bytes do arquivo, ou nada se ele não chegou inteiro.
    public byte[] inicio(String chave, long tamanho) {
        var resposta = chamar(HttpRequest.newBuilder(URI.create(linkDeLeitura(chave))).header("Range", "bytes=0-11"));
        boolean inteiro = resposta.headers().firstValue("Content-Range").orElse("").endsWith("/" + tamanho);
        return resposta.statusCode() == 206 && inteiro ? resposta.body() : new byte[0];
    }

    public boolean apagar(String chave) {
        int status = chamar(HttpRequest.newBuilder(URI.create(assinar("DELETE", chave, Duration.ofMinutes(5), Map.of()))).DELETE()).statusCode();
        return status < 300 || status == 404;
    }

    private java.net.http.HttpResponse<byte[]> chamar(HttpRequest.Builder pedido) {
        try {
            return http.send(pedido.timeout(Duration.ofSeconds(10)).build(), BodyHandlers.ofByteArray());
        } catch (IOException e) {
            log.error("Falha no armazenamento de arquivos: {}", e.getClass().getSimpleName());
            throw ApiException.indisponivel("Não foi possível falar com o armazenamento de arquivos. Tente novamente.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException(e);
        }
    }

    private String assinar(String metodo, String chave, Duration validade, Map<String, String> cabecalhos) {
        if (!ligado()) throw ApiException.indisponivel("O envio de arquivos ainda não está ligado neste servidor.");
        URI endereco = URI.create(url + "/" + bucket + "/" + chave);
        String momento = MOMENTO.format(Instant.now());
        String escopo = momento.substring(0, 8) + "/" + regiao + "/s3/aws4_request";

        var assinados = new TreeMap<>(cabecalhos);
        assinados.put("host", endereco.getAuthority());
        String nomes = String.join(";", assinados.keySet());
        var parametros = new TreeMap<>(Map.of("X-Amz-Algorithm", "AWS4-HMAC-SHA256", "X-Amz-Credential", chaveAcesso + "/" + escopo,
                "X-Amz-Date", momento, "X-Amz-Expires", String.valueOf(validade.toSeconds()), "X-Amz-SignedHeaders", nomes));
        String consulta = parametros.entrySet().stream().map(p -> p.getKey() + "=" + URLEncoder.encode(p.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
        String pedido = String.join("\n", metodo, endereco.getRawPath(), consulta,
                assinados.entrySet().stream().map(c -> c.getKey() + ":" + c.getValue() + "\n").collect(Collectors.joining()), nomes, "UNSIGNED-PAYLOAD");

        byte[] assinante = ("AWS4" + segredo).getBytes(StandardCharsets.UTF_8);
        for (String parte : escopo.split("/")) assinante = hmac(assinante, parte);
        String assinatura = hex(hmac(assinante, String.join("\n", "AWS4-HMAC-SHA256", momento, escopo, hex(sha256(pedido)))));
        return endereco + "?" + consulta + "&X-Amz-Signature=" + assinatura;
    }

    private static byte[] hmac(byte[] chave, String texto) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(chave, "HmacSHA256"));
            return mac.doFinal(texto.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static byte[] sha256(String texto) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(texto.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String hex(byte[] bytes) {
        return HexFormat.of().formatHex(bytes);
    }
}
