package com.musicMakers.Projeto.domain.dto;

import java.math.BigDecimal;

public record MesCaixaResponse(String mes, BigDecimal entrou, BigDecimal saiu) {
}
