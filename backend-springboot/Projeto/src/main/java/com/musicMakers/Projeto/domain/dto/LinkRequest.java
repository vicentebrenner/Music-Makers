package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;

public record LinkRequest(@NotBlank(message = "Este link é inválido, já foi usado ou expirou. Peça um novo.") String token) {
}
