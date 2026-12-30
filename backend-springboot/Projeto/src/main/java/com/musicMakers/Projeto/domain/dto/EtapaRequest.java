package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Negociacao;
import jakarta.validation.constraints.NotNull;

public record EtapaRequest(@NotNull(message = "Informe a etapa.") Negociacao.Etapa etapa, Negociacao.Motivo motivo) {
}
