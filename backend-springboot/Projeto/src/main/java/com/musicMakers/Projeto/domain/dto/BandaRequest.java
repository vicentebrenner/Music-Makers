package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BandaRequest(
        @NotBlank(message = "Informe o nome da banda.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @Size(max = 100, message = "Gênero muito longo.") String generoMusical,
        @Size(max = 3000, message = "Descrição muito longa.") String descricao,
        @Size(max = 150, message = "Cidade muito longa.") String cidade,
        @Pattern(regexp = BandaUpdateDTO.ESTADOS, message = "Estado inválido.") String estado,
        @Size(max = 255, message = "Contato muito longo.") String contato) {
}
