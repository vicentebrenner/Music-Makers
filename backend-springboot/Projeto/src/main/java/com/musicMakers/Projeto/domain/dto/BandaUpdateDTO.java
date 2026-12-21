package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record BandaUpdateDTO(
        @Size(min = 1, max = 255, message = "Informe um nome de até 255 caracteres.") String nome,
        @Size(max = 100, message = "Gênero muito longo.") String generoMusical,
        String descricao,
        LocalDate dataFormacao) {
}
