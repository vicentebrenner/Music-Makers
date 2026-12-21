package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record AlterarTipoRequest(
        @NotNull(message = "Informe o tipo de conta.") @Pattern(regexp = "MUSICO|GESTOR", message = "Tipo de conta inválido.") String tipoUsuario) {
}
