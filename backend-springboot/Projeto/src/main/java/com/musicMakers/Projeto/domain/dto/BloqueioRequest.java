package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.service.BloqueioService.Origem;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

// alvo é o @usuário, o endereço da banda ou o número da vaga, do convite ou da candidatura
public record BloqueioRequest(@NotNull(message = "Dados inválidos.") Origem origem, @NotBlank(message = "Dados inválidos.") String alvo) {
}
