package com.musicMakers.Projeto.domain.dto;

import java.math.BigDecimal;

// Cada parte só vem preenchida para quem tem acesso a ela.
public record PainelResponse(BandaResumo banda, EventoResponse proximo, Caixa caixa, Repertorio repertorio, Long membros, Long vagasAbertas,
                             Long candidaturas) {

    public record Caixa(BigDecimal entradas, BigDecimal saidas, long pendentes) {
    }

    public record Repertorio(long novas, long emEstudo, long prontas) {
    }
}
