package com.musicMakers.Projeto.domain.dto;

import java.math.BigDecimal;
import java.util.List;

// Quem não cuida do financeiro recebe só a própria parte, sem os valores do show.
public record CacheResponse(boolean podeEditar, BigDecimal entrou, BigDecimal gastos, List<Parte> partes, List<Pessoa> pessoas) {

    public record Parte(Long lancamentoId, Long usuarioId, String nome, BigDecimal valor, boolean pago) {
    }

    public record Pessoa(Long usuarioId, String nome) {
    }
}
