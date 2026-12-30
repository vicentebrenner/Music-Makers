package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Evento;
import com.musicMakers.Projeto.domain.entity.Financeiro;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record FinanceiroResponse(Long id, String tipo, String descricao, BigDecimal valor, LocalDate dataTransacao, String categoria, String status,
                                 Compromisso evento, HistoricoResponse.Pessoa pessoa, List<ArquivoResponse> arquivos) {

    public record Compromisso(Long id, Evento.Tipo tipo, String titulo, LocalDateTime inicio) {
    }

    public static FinanceiroResponse de(Financeiro f, List<ArquivoResponse> arquivos) {
        Evento e = f.getEvento();
        return new FinanceiroResponse(f.getId(), f.getTipo(), f.getDescricao(), f.getValor(), f.getDataTransacao(), f.getCategoria(), f.getStatus(),
                e == null ? null : new Compromisso(e.getId(), e.getTipo(), e.getTitulo(), e.getInicio()), HistoricoResponse.Pessoa.de(f.getPessoa()), arquivos);
    }
}
