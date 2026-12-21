package com.musicMakers.Projeto.service;

import org.junit.jupiter.api.Test;

import javax.crypto.Cipher;
import javax.crypto.KeyAgreement;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.interfaces.ECPublicKey;
import java.util.Arrays;

import static com.musicMakers.Projeto.service.Push.*;
import static org.assertj.core.api.Assertions.assertThat;

class PushTest {

    // Faz o papel do navegador: abre a mensagem com a chave privada do aparelho, como manda a RFC 8291.
    @Test
    void aparelhoConsegueAbrirAMensagem() throws Exception {
        var aparelho = novoPar();
        byte[] publica = bytes((ECPublicKey) aparelho.getPublic());
        byte[] segredo = new byte[16];
        Arrays.fill(segredo, (byte) 7);

        byte[] corpo = cifrar("{\"oi\":\"ção\"}".getBytes(StandardCharsets.UTF_8), publica, segredo);
        var leitura = ByteBuffer.wrap(corpo);
        byte[] sal = new byte[16];
        leitura.get(sal);
        assertThat(leitura.getInt()).isEqualTo(4096);
        assertThat(leitura.get()).isEqualTo((byte) 65);
        byte[] doServidor = new byte[65];
        leitura.get(doServidor);
        byte[] cifrado = new byte[leitura.remaining()];
        leitura.get(cifrado);

        var ecdh = KeyAgreement.getInstance("ECDH");
        ecdh.init(aparelho.getPrivate());
        ecdh.doPhase(Push.publica(doServidor, ((ECPublicKey) aparelho.getPublic()).getParams()), true);
        byte[] ikm = hmac(hmac(segredo, ecdh.generateSecret()), juntar("WebPush: info\0".getBytes(), publica, doServidor, new byte[]{1}));
        byte[] prk = hmac(sal, ikm);
        byte[] chave = Arrays.copyOf(hmac(prk, juntar("Content-Encoding: aes128gcm\0".getBytes(), new byte[]{1})), 16);
        byte[] nonce = Arrays.copyOf(hmac(prk, juntar("Content-Encoding: nonce\0".getBytes(), new byte[]{1})), 12);
        var aes = Cipher.getInstance("AES/GCM/NoPadding");
        aes.init(Cipher.DECRYPT_MODE, new SecretKeySpec(chave, "AES"), new GCMParameterSpec(128, nonce));
        byte[] aberto = aes.doFinal(cifrado);

        assertThat(aberto[aberto.length - 1]).isEqualTo((byte) 2);
        assertThat(new String(aberto, 0, aberto.length - 1, StandardCharsets.UTF_8)).isEqualTo("{\"oi\":\"ção\"}");
    }

    @Test
    void soServicosDePushConhecidos() {
        assertThat(permitido(URI.create("https://fcm.googleapis.com/fcm/send/abc"))).isTrue();
        assertThat(permitido(URI.create("https://web.push.apple.com/abc"))).isTrue();
        assertThat(permitido(URI.create("https://wns2-bl2p.notify.windows.com/w/?token=abc"))).isTrue();
        assertThat(permitido(URI.create("http://fcm.googleapis.com/abc"))).isFalse();
        assertThat(permitido(URI.create("https://fcm.googleapis.com:8443/abc"))).isFalse();
        assertThat(permitido(URI.create("https://169.254.169.254/latest"))).isFalse();
        assertThat(permitido(URI.create("https://localhost/abc"))).isFalse();
        assertThat(permitido(URI.create("https://fcm.googleapis.com.ataque.com/abc"))).isFalse();
        assertThat(permitido(URI.create("https://x@fcm.googleapis.com/abc"))).isFalse();
    }
}
