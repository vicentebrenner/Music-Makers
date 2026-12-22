package com.musicMakers.Projeto.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.musicMakers.Projeto.exception.ApiException;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class LimiteTentativas {

    private static final int POR_CONTA = 5;
    private static final int POR_IP = 30;
    // O plano grátis do Resend manda 100 por dia: uma pessoa só não pode gastar tudo.
    private static final int EMAILS_POR_DIA = 20;
    // O Deezer bloqueia o servidor inteiro se um só exagerar.
    private static final int BUSCAS_POR_MINUTO = 60;

    private final Cache<String, AtomicInteger> contadores = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofMinutes(1))
            .maximumSize(50_000)
            .build();
    private final Cache<String, AtomicInteger> emails = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofDays(1))
            .maximumSize(50_000)
            .build();

    public void verificar(String email, String ip) {
        if (total(conta(email, ip)) >= POR_CONTA || total(rede(ip)) >= POR_IP) throw ApiException.muitasTentativas();
    }

    public void registrar(String email, String ip) {
        somar(conta(email, ip));
        somar(rede(ip));
    }

    public void registrarEmail(String ip) {
        if (emails.get(rede(ip), k -> new AtomicInteger()).incrementAndGet() > EMAILS_POR_DIA) throw ApiException.muitosEmails();
    }

    public void registrarBusca(Long usuarioId) {
        String chave = "busca|" + usuarioId;
        somar(chave);
        if (total(chave) > BUSCAS_POR_MINUTO) throw ApiException.muitasTentativas();
    }

    // No IPv6 cada casa recebe uma faixa inteira de endereços, então vale o começo dele.
    private static String rede(String ip) {
        if (!ip.contains(":")) return ip;
        try {
            return HexFormat.of().formatHex(InetAddress.getByName(ip).getAddress(), 0, 8);
        } catch (UnknownHostException | IndexOutOfBoundsException e) {
            return ip;
        }
    }

    private String conta(String email, String ip) {
        return email.trim().toLowerCase() + "|" + rede(ip);
    }

    private int total(String chave) {
        AtomicInteger contador = contadores.getIfPresent(chave);
        return contador == null ? 0 : contador.get();
    }

    private void somar(String chave) {
        contadores.get(chave, k -> new AtomicInteger()).incrementAndGet();
    }
}
