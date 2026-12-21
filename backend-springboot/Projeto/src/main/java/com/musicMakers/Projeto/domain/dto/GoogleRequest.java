package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record GoogleRequest(
        @NotBlank(message = "Não foi possível entrar com o Google.") String credential,
        @Pattern(regexp = "MUSICO|GESTOR", message = "Tipo de conta inválido.") String tipoUsuario,
        @Pattern(regexp = PreferenciasRequest.TEMAS, message = "Valor inválido.") String tema,
        @Pattern(regexp = PreferenciasRequest.IDIOMAS, message = "Valor inválido.") String idioma) {
}
