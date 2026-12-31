package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Negociacao;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record NegociacaoRequest(
        @NotBlank(message = "Informe o local ou o evento.") @Size(max = 150, message = "Título muito longo.") String titulo,
        @Size(max = 150, message = "Nome muito longo.") String contratante,
        @Size(max = 30, message = "Texto muito longo.") String telefone,
        LocalDate dia,
        @Positive(message = "O valor deve ser maior que zero.") @Digits(integer = 8, fraction = 2, message = "Valor inválido.") BigDecimal valor,
        @Size(max = 150, message = "Texto muito longo.") String proximoPasso,
        LocalDate proximoEm,
        @Size(max = 3000, message = "Texto muito longo.") String anotacoes,
        // Só ao criar. Depois, a etapa muda por conta própria
        Negociacao.Etapa etapa,
        // A que a tela abriu. Sem ela, salva por cima
        Integer versao) {
}
