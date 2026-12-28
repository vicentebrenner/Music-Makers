package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CandidaturaRequest(
        @NotNull(message = "Informe a vaga.") Long vagaId,
        @Size(max = 1000, message = "Mensagem muito longa.") String mensagem,
        Boolean mostraContato) {
}
