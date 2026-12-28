package com.musicMakers.Projeto.domain.dto;

import java.math.BigDecimal;
import java.util.List;

// Cada parte só vem preenchida para quem tem acesso a ela.
public record PainelResponse(BandaResumo banda, EventoResponse proximo, List<EventoResponse> depois, MeuCache meuCache, Caixa caixa, Repertorio repertorio, Long membros, List<Integrante> integrantes,
                             List<VagaAberta> vagas, Long candidaturas) {

    // Só o que é da própria pessoa: tudo o que falta receber e o que recebeu no ano
    public record MeuCache(BigDecimal aReceber, BigDecimal recebido) {
    }

    // Só os primeiros, para as fotos
    public record Integrante(String nome, String foto) {
    }

    public record VagaAberta(Long id, String titulo, long pendentes) {
    }

    public record Caixa(BigDecimal entradas, BigDecimal saidas, long pendentes) {
    }

    public record Repertorio(long novas, long emEstudo, long prontas) {
    }
}
