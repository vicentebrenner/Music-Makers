package com.musicMakers.Projeto.security;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.musicMakers.Projeto.exception.ApiException;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class LimiteTentativas {

    private static final int POR_CONTA = 5;
    private static final int POR_IP = 30;

    private final Cache<String, AtomicInteger> contadores = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofMinutes(1))
            .maximumSize(50_000)
            .build();

    public void verificar(String email, String ip) {
        if (total(conta(email, ip)) >= POR_CONTA || total(ip) >= POR_IP) throw ApiException.muitasTentativas();
    }

    public void registrar(String email, String ip) {
        somar(conta(email, ip));
        somar(ip);
    }

    private String conta(String email, String ip) {
        return email.trim().toLowerCase() + "|" + ip;
    }

    private int total(String chave) {
        AtomicInteger contador = contadores.getIfPresent(chave);
        return contador == null ? 0 : contador.get();
    }

    private void somar(String chave) {
        contadores.get(chave, k -> new AtomicInteger()).incrementAndGet();
    }
}
