package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Map;

public record IntegranteRequest(
        @Size(max = 100, message = "Função muito longa.") String funcao,
        @NotNull(message = "Informe se é gestor.") Boolean gestor,
        @NotNull(message = "Informe as permissões.") Map<String, Boolean> permissoes) {
}
