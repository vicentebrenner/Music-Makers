package com.musicMakers.Projeto.domain.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// Cada parte só vem preenchida para quem tem acesso a ela.
public record PainelResponse(BandaResumo banda, EventoResponse proximo, List<EventoResponse> depois, MeuCache meuCache, Caixa caixa, Repertorio repertorio, Long membros, Long candidaturas, BigDecimal aReceber, SemSetlist semSetlist) {

    // Só o que é da própria pessoa: tudo o que falta receber e o que recebeu no ano
    public record MeuCache(BigDecimal aReceber, BigDecimal recebido) {
    }

    // O próximo show ainda sem música escolhida
    public record SemSetlist(Long id, String titulo, LocalDateTime inicio) {
    }

    public record Caixa(BigDecimal entradas, BigDecimal saidas, long pendentes) {
    }

    public record Repertorio(long novas, long emEstudo, long prontas) {
    }
}
