package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// O que não vier fica como está.
public record PerfilUpdateDTO(
        String username,
        @Size(max = 255, message = "Texto muito longo.") String instrumentosPrincipais,
        @Size(max = 50, message = "Texto muito longo.") String nivelHabilidade,
        @Size(max = 255, message = "Texto muito longo.") String generosMusicais,
        @Size(max = 150, message = "Texto muito longo.") String cidade,
        @Pattern(regexp = BandaUpdateDTO.ESTADOS, message = "Estado inválido.") String estado,
        @Size(max = 3000, message = "Texto muito longo.") String biografia,
        String linkVideos,
        @Size(max = 30, message = "Texto muito longo.") String whatsapp,
        Boolean publico,
        Boolean mostraEmail,
        Boolean mostraWhatsapp,
        Boolean avisaVagas,
        @Pattern(regexp = BandaUpdateDTO.CORES, message = "Valor inválido.") String cor) {
}
