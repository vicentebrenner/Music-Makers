package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record VagaRequest(
        @NotBlank(message = "Informe o título da vaga.") @Size(max = 255, message = "Título muito longo.") String titulo,
        @NotBlank(message = "Informe o instrumento.") @Size(max = 100, message = "Instrumento muito longo.") String instrumento,
        @Size(max = 3000, message = "Descrição muito longa.") String descricao,
        @Size(max = 100, message = "Nível inválido.") String nivel,
        @Size(max = 150, message = "Cidade muito longa.") String cidade,
        @Pattern(regexp = BandaUpdateDTO.ESTADOS, message = "Estado inválido.") String estado,
        @Min(value = 1, message = "Confira a quantidade de vagas.") @Max(value = 50, message = "Confira a quantidade de vagas.") Integer quantidade,
        LocalDate dataLimite,
        @Pattern(regexp = "|CACHE|COMBINAR|SEM_CACHE", message = "Valor inválido.") String pagamento,
        @Size(max = 100, message = "Texto muito longo.") String ensaios,
        @Pattern(regexp = "ABERTA|PAUSADA|PREENCHIDA", message = "Status inválido.") String status) {
}
