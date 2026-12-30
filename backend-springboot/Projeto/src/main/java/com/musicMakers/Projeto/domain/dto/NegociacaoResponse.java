package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Negociacao;
import com.musicMakers.Projeto.domain.entity.NegociacaoEtapa;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public record NegociacaoResponse(Long id, String titulo, String contratante, String telefone, LocalDate dia, BigDecimal valor, String proximoPasso, LocalDate proximoEm,
                                 String anotacoes, Negociacao.Etapa etapa, Negociacao.Motivo motivo, Instant mudouEm, LocalDate fechouEm, Long eventoId, boolean ocupada) {

    public record Passagem(Negociacao.Etapa etapa, Negociacao.Motivo motivo, String pessoa, Instant criadoEm) {
        public static Passagem de(NegociacaoEtapa e) {
            return new Passagem(e.getEtapa(), e.getMotivo(), e.getPessoa() == null ? null : e.getPessoa().getNome(), e.getCriadoEm());
        }
    }

    public static NegociacaoResponse de(Negociacao n, boolean ocupada) {
        return new NegociacaoResponse(n.getId(), n.getTitulo(), n.getContratante(), n.getTelefone(), n.getDia(), n.getValor(), n.getProximoPasso(), n.getProximoEm(),
                n.getAnotacoes(), n.getEtapa(), n.getMotivo(), n.getMudouEm(), n.getFechouEm(), n.getEvento() == null ? null : n.getEvento().getId(), ocupada);
    }
}
