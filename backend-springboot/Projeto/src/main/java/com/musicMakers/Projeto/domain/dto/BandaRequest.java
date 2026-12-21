package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record BandaRequest(
        @NotBlank(message = "Informe o nome da banda.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @Size(max = 100, message = "Gênero muito longo.") String generoMusical,
        String descricao,
        LocalDate dataFormacao) {
}
