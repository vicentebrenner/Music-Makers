package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record BandaRequest(
        @NotBlank(message = "Informe o nome da banda.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @Size(max = 100, message = "Gênero muito longo.") String generoMusical,
        String descricao,
        LocalDate dataFormacao,
        @Size(max = 150, message = "Cidade muito longa.") String cidade,
        @Size(max = 100, message = "Estado muito longo.") String estado,
        @Size(max = 255, message = "Contato muito longo.") String contato) {
}
