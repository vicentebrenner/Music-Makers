package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;

// email: o que ficou guardado no aparelho em que a conta foi criada
public record VerificacaoRequest(@NotBlank(message = "Este link é inválido, já foi usado ou expirou. Peça um novo.") String token, String email) {
}
