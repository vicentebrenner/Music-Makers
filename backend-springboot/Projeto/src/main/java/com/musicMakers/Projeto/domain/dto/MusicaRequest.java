package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MusicaRequest(
        @NotBlank(message = "Informe o nome da música.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @Size(max = 100, message = "Origem muito longa.") String origem,
        @Pattern(regexp = "NOVA|EM_ESTUDO|PRONTA", message = "Status inválido.") String status,
        @Pattern(regexp = "(blob:)?https?://.*", message = "Link da partitura inválido.") String partituraUrl,
        @Size(max = 10, message = "Tom muito longo.") String tom,
        @Min(value = 0, message = "Andamento inválido.") @Max(value = 400, message = "Andamento inválido.") Integer bpm,
        @Min(value = 0, message = "Duração inválida.") @Max(value = 36000, message = "Duração inválida.") Integer duracao,
        @Size(max = 500, message = "Link muito longo.") @Pattern(regexp = "(https?://\\S+)?", message = "O link deve começar com http:// ou https://.") String link) {
}
