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
    private static final int EMAILS_POR_CONTA = 10;
    // O plano grátis do Resend manda 100 por dia. Escola e operadora põem muita gente no mesmo IP, e uma rede só não pode gastar tudo
    private static final int EMAILS_POR_IP = 30;
    // A partir daqui a agenda da banda avisa só no app
    private static final int EMAILS_DA_BANDA = 30;
    private static final int CONVITES_POR_DIA = 30;
    // Vindos de qualquer lugar: trocar de IP não zera
    private static final int ERROS_POR_HORA = 50;
    // O Deezer bloqueia o servidor inteiro se um só exagerar.
    private static final int BUSCAS_POR_MINUTO = 60;
    private static final int PESSOAS_POR_MINUTO = 20;

    private final Cache<String, AtomicInteger> contadores = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofMinutes(1))
            .maximumSize(50_000)
            .build();
    private final Cache<String, AtomicInteger> erros = Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofHours(1))
            .maximumSize(50_000)
            .build();
    private final Cache<String, AtomicInteger> doDia = Caffeine.newBuilder()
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

    public void registrarEmail(String email, String ip) {
        if (doDia.get(conta(email, ip), k -> new AtomicInteger()).incrementAndGet() > EMAILS_POR_CONTA
                || doDia.get(rede(ip), k -> new AtomicInteger()).incrementAndGet() > EMAILS_POR_IP) throw ApiException.muitosEmails();
    }

    public void registrarConvite(Long usuarioId) {
        if (doDia.get("convite|" + usuarioId, k -> new AtomicInteger()).incrementAndGet() > CONVITES_POR_DIA) throw ApiException.muitosConvites();
    }

    public boolean cabeEmailDaBanda(Long bandaId, int quantos) {
        return doDia.get("banda|" + bandaId, k -> new AtomicInteger()).getAndAdd(quantos) < EMAILS_DA_BANDA;
    }

    // Conta antes de conferir a senha: pedidos juntos não passam na frente da conta
    public void contarLogin(String email, String ip) {
        if (somar(conta(email, ip)) > POR_CONTA || somar(rede(ip)) > POR_IP) throw ApiException.muitasTentativas();
        if (erros.get(email.trim().toLowerCase(), k -> new AtomicInteger()).incrementAndGet() > ERROS_POR_HORA) throw ApiException.contaTravada();
    }

    public void acertou(String email, String ip) {
        for (var contador : new AtomicInteger[]{contadores.getIfPresent(conta(email, ip)), contadores.getIfPresent(rede(ip)), erros.getIfPresent(email.trim().toLowerCase())}) {
            if (contador != null) contador.decrementAndGet();
        }
    }

    public void registrarBusca(Long usuarioId) {
        String chave = "busca|" + usuarioId;
        somar(chave);
        if (total(chave) > BUSCAS_POR_MINUTO) throw ApiException.muitasTentativas();
    }

    public void registrarBuscaDePessoa(Long usuarioId) {
        if (somar("pessoa|" + usuarioId) > PESSOAS_POR_MINUTO) throw ApiException.muitasTentativas();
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

    private int somar(String chave) {
        return contadores.get(chave, k -> new AtomicInteger()).incrementAndGet();
    }
}
