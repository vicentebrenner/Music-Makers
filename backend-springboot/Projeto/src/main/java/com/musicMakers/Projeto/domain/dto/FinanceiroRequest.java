package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public record FinanceiroRequest(
        @NotNull(message = "Informe o tipo.") @Pattern(regexp = "RECEITA|DESPESA", message = "O tipo deve ser RECEITA ou DESPESA.") String tipo,
        @Size(max = 255, message = "Descrição muito longa.") String descricao,
        @NotNull(message = "Informe o valor.") @Positive(message = "O valor deve ser maior que zero.") @Digits(integer = 8, fraction = 2, message = "Valor inválido.") BigDecimal valor,
        LocalDate dataTransacao,
        @Size(max = 100, message = "Categoria muito longa.") String categoria,
        @Pattern(regexp = "PAGO|PENDENTE", message = "Status inválido.") String status,
        Long eventoId,
        UUID pedido) {
}
