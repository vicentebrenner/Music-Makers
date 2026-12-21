package com.musicMakers.Projeto.service;

import com.musicMakers.Projeto.domain.dto.AvisosResponse;
import com.musicMakers.Projeto.domain.dto.InscricaoPushRequest;
import com.musicMakers.Projeto.domain.entity.Aviso;
import com.musicMakers.Projeto.exception.ApiException;
import com.musicMakers.Projeto.security.AutorizacaoService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import tools.jackson.databind.ObjectMapper;

import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.ECPublicKey;
import java.security.spec.*;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

// Notificação no aparelho (Web Push), feita à mão: assinatura VAPID (RFC 8292) e conteúdo cifrado (RFC 8291).
@Slf4j
@Service
@RequiredArgsConstructor
public class Push {

    private static final Base64.Encoder B64 = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder LER_B64 = Base64.getUrlDecoder();
    private static final SecureRandom SORTE = new SecureRandom();
    // Só os serviços de push dos navegadores. O endereço vem do aparelho e não pode apontar para outro lugar.
    private static final Set<String> SERVICOS = Set.of("fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com");

    private final JdbcTemplate banco;
    private final AutorizacaoService autorizacao;
    private final ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final ExecutorService envios = Executors.newVirtualThreadPerTaskExecutor();

    @Value("${app.frontend-url}")
    private String frontendUrl;

    private KeyPair vapid;

    private record Envio(String endereco, String chave, String segredo, byte[] conteudo) {
    }

    public String chavePublica() {
        return B64.encodeToString(bytes((ECPublicKey) chaves().getPublic()));
    }

    public void inscrever(InscricaoPushRequest dados) {
        URI endereco = URI.create(dados.endpoint());
        if (!permitido(endereco)) throw ApiException.invalido("Aparelho inválido.");
        try {
            if (LER_B64.decode(dados.keys().p256dh()).length != 65 || LER_B64.decode(dados.keys().auth()).length != 16) throw new IllegalArgumentException();
        } catch (IllegalArgumentException e) {
            throw ApiException.invalido("Aparelho inválido.");
        }
        // O mesmo aparelho passa para quem entrou por último
        banco.update("""
                INSERT INTO inscricao_push (usuario_id, endereco, chave, segredo) VALUES (?, ?, ?, ?)
                ON CONFLICT (endereco) DO UPDATE SET usuario_id = EXCLUDED.usuario_id, chave = EXCLUDED.chave, segredo = EXCLUDED.segredo""",
                autorizacao.usuarioAtual().getId(), dados.endpoint(), dados.keys().p256dh(), dados.keys().auth());
    }

    public void cancelar(String endereco) {
        banco.update("DELETE FROM inscricao_push WHERE endereco = ? AND usuario_id = ?", endereco, autorizacao.usuarioAtual().getId());
    }

    // O texto é montado já agora, com a transação aberta; o envio só sai depois que os avisos foram salvos.
    void enviar(List<Aviso> avisos) {
        if (avisos.isEmpty()) return;
        var porPessoa = new HashMap<Long, List<byte[]>>();
        for (Aviso aviso : avisos) {
            String idioma = "en".equals(aviso.getUsuario().getIdioma()) ? "en" : "pt-BR";
            byte[] conteudo = json.writeValueAsBytes(Map.of("aviso", AvisosResponse.AvisoItem.de(aviso), "idioma", idioma));
            porPessoa.computeIfAbsent(aviso.getUsuario().getId(), k -> new ArrayList<>()).add(conteudo);
        }
        var envios = new ArrayList<Envio>();
        String ids = String.join(",", Collections.nCopies(porPessoa.size(), "?"));
        banco.query("SELECT usuario_id, endereco, chave, segredo FROM inscricao_push WHERE usuario_id IN (" + ids + ")", linha -> {
            for (byte[] conteudo : porPessoa.get(linha.getLong(1))) envios.add(new Envio(linha.getString(2), linha.getString(3), linha.getString(4), conteudo));
        }, porPessoa.keySet().toArray());
        if (envios.isEmpty()) return;
        Runnable enviarTodos = () -> envios.forEach(e -> this.envios.submit(() -> mandar(e)));
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    enviarTodos.run();
                }
            });
        } else {
            enviarTodos.run();
        }
    }

    private void mandar(Envio envio) {
        try {
            URI endereco = URI.create(envio.endereco());
            var pedido = HttpRequest.newBuilder(endereco)
                    .timeout(Duration.ofSeconds(10))
                    .header("Authorization", "vapid t=" + assinatura(endereco) + ", k=" + chavePublica())
                    .header("Content-Encoding", "aes128gcm")
                    .header("Content-Type", "application/octet-stream")
                    .header("TTL", String.valueOf(Duration.ofDays(1).toSeconds()))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(cifrar(envio.conteudo(), LER_B64.decode(envio.chave()), LER_B64.decode(envio.segredo()))))
                    .build();
            int status = http.send(pedido, HttpResponse.BodyHandlers.discarding()).statusCode();
            // O aparelho desligou as notificações ou desinstalou o app
            if (status == 404 || status == 410) banco.update("DELETE FROM inscricao_push WHERE endereco = ?", envio.endereco());
            else if (status >= 300) log.warn("Serviço de push respondeu {}", status);
        } catch (Exception e) {
            log.warn("Falha ao enviar notificação: {}", e.getClass().getSimpleName());
        }
    }

    static boolean permitido(URI endereco) {
        String host = endereco.getHost();
        return "https".equals(endereco.getScheme()) && endereco.getPort() == -1 && endereco.getUserInfo() == null && host != null
                && (SERVICOS.contains(host) || host.endsWith(".notify.windows.com") || host.endsWith(".push.apple.com"));
    }

    private String assinatura(URI endereco) throws GeneralSecurityException {
        String contato = frontendUrl.startsWith("https://") ? frontendUrl : "mailto:contato@musicmakers.invalid";
        String cabecalho = B64.encodeToString("{\"typ\":\"JWT\",\"alg\":\"ES256\"}".getBytes(StandardCharsets.UTF_8));
        String dados = B64.encodeToString(json.writeValueAsBytes(Map.of("aud", endereco.getScheme() + "://" + endereco.getHost(),
                "exp", Instant.now().plus(Duration.ofHours(12)).getEpochSecond(), "sub", contato)));
        Signature ecdsa = Signature.getInstance("SHA256withECDSAinP1363Format");
        ecdsa.initSign(chaves().getPrivate());
        ecdsa.update((cabecalho + "." + dados).getBytes(StandardCharsets.US_ASCII));
        return cabecalho + "." + dados + "." + B64.encodeToString(ecdsa.sign());
    }

    static byte[] cifrar(byte[] texto, byte[] chaveDoAparelho, byte[] segredo) throws GeneralSecurityException {
        KeyPair local = novoPar();
        ECPublicKey aparelho = publica(chaveDoAparelho, ((ECPublicKey) local.getPublic()).getParams());
        KeyAgreement ecdh = KeyAgreement.getInstance("ECDH");
        ecdh.init(local.getPrivate());
        ecdh.doPhase(aparelho, true);
        byte[] localBytes = bytes((ECPublicKey) local.getPublic());
        byte[] ikm = hmac(hmac(segredo, ecdh.generateSecret()), juntar("WebPush: info\0".getBytes(StandardCharsets.US_ASCII), chaveDoAparelho, localBytes, new byte[]{1}));
        byte[] sal = new byte[16];
        SORTE.nextBytes(sal);
        byte[] prk = hmac(sal, ikm);
        byte[] chave = Arrays.copyOf(hmac(prk, juntar("Content-Encoding: aes128gcm\0".getBytes(StandardCharsets.US_ASCII), new byte[]{1})), 16);
        byte[] nonce = Arrays.copyOf(hmac(prk, juntar("Content-Encoding: nonce\0".getBytes(StandardCharsets.US_ASCII), new byte[]{1})), 12);
        Cipher aes = Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(chave, "AES"), new GCMParameterSpec(128, nonce));
        byte[] cifrado = aes.doFinal(juntar(texto, new byte[]{2}));
        return ByteBuffer.allocate(16 + 4 + 1 + 65 + cifrado.length).put(sal).putInt(4096).put((byte) 65).put(localBytes).put(cifrado).array();
    }

    // Gerada na primeira vez e guardada no banco: trocar a chave faria todo aparelho ter de aceitar de novo.
    private synchronized KeyPair chaves() {
        if (vapid != null) return vapid;
        try {
            var salva = banco.queryForList("SELECT valor FROM chave_servidor WHERE nome = 'vapid'", String.class);
            if (salva.isEmpty()) {
                KeyPair par = novoPar();
                String valor = B64.encodeToString(par.getPrivate().getEncoded()) + "." + B64.encodeToString(par.getPublic().getEncoded());
                banco.update("INSERT INTO chave_servidor (nome, valor) VALUES ('vapid', ?) ON CONFLICT DO NOTHING", valor);
                salva = banco.queryForList("SELECT valor FROM chave_servidor WHERE nome = 'vapid'", String.class);
            }
            String[] partes = salva.getFirst().split("\\.");
            KeyFactory fabrica = KeyFactory.getInstance("EC");
            vapid = new KeyPair(fabrica.generatePublic(new X509EncodedKeySpec(LER_B64.decode(partes[1]))),
                    fabrica.generatePrivate(new PKCS8EncodedKeySpec(LER_B64.decode(partes[0]))));
            return vapid;
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    static KeyPair novoPar() throws GeneralSecurityException {
        KeyPairGenerator gerador = KeyPairGenerator.getInstance("EC");
        gerador.initialize(new ECGenParameterSpec("secp256r1"));
        return gerador.generateKeyPair();
    }

    static ECPublicKey publica(byte[] ponto, ECParameterSpec curva) throws GeneralSecurityException {
        if (ponto.length != 65 || ponto[0] != 4) throw new InvalidKeyException();
        var xy = new ECPoint(new BigInteger(1, Arrays.copyOfRange(ponto, 1, 33)), new BigInteger(1, Arrays.copyOfRange(ponto, 33, 65)));
        return (ECPublicKey) KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(xy, curva));
    }

    // Formato sem compressão: 0x04, x e y com 32 bytes cada
    static byte[] bytes(ECPublicKey chave) {
        return juntar(new byte[]{4}, trinta(chave.getW().getAffineX()), trinta(chave.getW().getAffineY()));
    }

    static byte[] hmac(byte[] chave, byte[] dados) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(chave, "HmacSHA256"));
        return mac.doFinal(dados);
    }

    private static byte[] trinta(BigInteger numero) {
        byte[] b = numero.toByteArray();
        byte[] saida = new byte[32];
        int n = Math.min(b.length, 32);
        System.arraycopy(b, b.length - n, saida, 32 - n, n);
        return saida;
    }

    static byte[] juntar(byte[]... partes) {
        var saida = new ByteArrayOutputStream();
        for (byte[] p : partes) saida.writeBytes(p);
        return saida.toByteArray();
    }
}
