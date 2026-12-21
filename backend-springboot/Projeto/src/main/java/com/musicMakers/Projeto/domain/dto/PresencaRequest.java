package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Presenca.Resposta;
import jakarta.validation.constraints.NotNull;

public record PresencaRequest(@NotNull(message = "Informe a resposta.") Resposta resposta) {
}
