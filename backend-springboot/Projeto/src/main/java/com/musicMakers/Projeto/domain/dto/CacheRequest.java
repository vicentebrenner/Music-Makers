package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.List;

public record CacheRequest(@NotNull(message = "Informe as partes.") @Size(max = 100, message = "A divisão tem pessoas demais.") List<@Valid @NotNull(message = "Informe as partes.") Parte> partes) {

    public record Parte(
            @NotNull(message = "Informe a pessoa.") Long usuarioId,
            @NotNull(message = "Informe o valor.") @Positive(message = "O valor deve ser maior que zero.") @Digits(integer = 8, fraction = 2, message = "Valor inválido.") BigDecimal valor) {
    }
}
