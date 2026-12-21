package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;

public record ExcluirContaRequest(@NotBlank(message = "Informe a senha.") String senha) {
}
