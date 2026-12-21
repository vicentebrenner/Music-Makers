package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record BandaUpdateDTO(
        @Size(min = 1, max = 255, message = "Informe um nome de até 255 caracteres.") String nome,
        @Size(max = 100, message = "Gênero muito longo.") String generoMusical,
        @Size(max = 3000, message = "Descrição muito longa.") String descricao,
        LocalDate dataFormacao,
        @Size(max = 150, message = "Cidade muito longa.") String cidade,
        @Size(max = 100, message = "Estado muito longo.") String estado,
        @Size(max = 255, message = "Contato muito longo.") String contato,
        Boolean publica,
        String endereco,
        String videos) {
}
