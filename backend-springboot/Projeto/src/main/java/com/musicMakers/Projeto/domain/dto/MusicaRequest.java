package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MusicaRequest(
        @NotBlank(message = "Informe o nome da música.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @Size(max = 100, message = "Origem muito longa.") String origem,
        @Pattern(regexp = "NOVA|EM_ESTUDO|PRONTA", message = "Status inválido.") String status,
        @Pattern(regexp = "(blob:)?https?://.*", message = "Link da partitura inválido.") String partituraUrl) {
}
