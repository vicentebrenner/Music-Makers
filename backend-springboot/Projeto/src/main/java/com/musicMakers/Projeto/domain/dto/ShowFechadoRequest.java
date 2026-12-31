package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// Do cartão fechado para a agenda. Com "lancar", o valor entra no financeiro como a receber, dividido se houver sinal
public record ShowFechadoRequest(
        @NotNull(message = "Informe quando começa.") LocalDateTime inicio,
        @NotNull(message = "Informe quando termina.") LocalDateTime fim,
        @Size(max = 255, message = "Local muito longo.") String local,
        Boolean avisar,
        Boolean lancar,
        @Positive(message = "O valor deve ser maior que zero.") @Digits(integer = 8, fraction = 2, message = "Valor inválido.") BigDecimal sinal) {
}
