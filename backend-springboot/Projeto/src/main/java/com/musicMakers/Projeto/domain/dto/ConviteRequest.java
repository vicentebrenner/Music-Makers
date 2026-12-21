package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotNull;

public record ConviteRequest(
        @NotNull(message = "Informe a banda.") Long bandaId,
        @NotNull(message = "Informe o músico.") Long usuarioConvidadoId) {
}
