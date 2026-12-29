package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ComunicadoRequest(
        @NotBlank(message = "Escreva o aviso.") @Size(max = 250, message = "O aviso pode ter até 250 letras.") String texto,
        @NotBlank(message = "Escreva o aviso.") @Size(max = 250, message = "O aviso pode ter até 250 letras.") String textoIngles) {
}
