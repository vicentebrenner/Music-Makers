package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;

public record GoogleRequest(@NotBlank(message = "Não foi possível entrar com o Google.") String credential) {
}
