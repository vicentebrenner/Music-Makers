package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record FeedbackRequest(
        @NotNull(message = "Escolha a nota.") @Min(value = 1, message = "Dados inválidos.") @Max(value = 5, message = "Dados inválidos.") Integer nota,
        @Size(max = 1000, message = "O texto pode ter até 1000 letras.") String texto) {
}
