package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MusicaUpdateDTO(
        @Size(min = 1, max = 255, message = "Informe um nome de até 255 caracteres.") String nome,
        @Size(max = 100, message = "Origem muito longa.") String origem,
        @Pattern(regexp = "NOVA|EM_ESTUDO|PRONTA", message = "Status inválido.") String status,
        @Pattern(regexp = "(blob:)?https?://.*", message = "Link da partitura inválido.") String partituraUrl) {
}
