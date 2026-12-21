package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotNull;

public record CandidaturaRequest(@NotNull(message = "Informe a vaga.") Long vagaId) {
}
