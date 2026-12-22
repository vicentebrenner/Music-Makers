package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RecuperarSenhaRequest(@NotBlank(message = "Informe o e-mail.") @Size(max = 255, message = "E-mail muito longo.") String email) {
}
