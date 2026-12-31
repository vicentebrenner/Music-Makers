package com.musicMakers.Projeto.domain.dto;

import java.math.BigDecimal;

// O que ficaria solto se o show saísse da agenda. Quem não cuida do financeiro ou das negociações recebe zero e falso.
public record PendenciasResponse(BigDecimal aReceber, BigDecimal aPagar, boolean negociacao) {
}
