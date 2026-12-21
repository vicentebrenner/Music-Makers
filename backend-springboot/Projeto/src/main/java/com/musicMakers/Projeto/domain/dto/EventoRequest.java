package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Evento;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record EventoRequest(
        @NotNull(message = "Informe o tipo.") Evento.Tipo tipo,
        @Size(max = 255, message = "Título muito longo.") String titulo,
        @NotNull(message = "Informe quando começa.") LocalDateTime inicio,
        @NotNull(message = "Informe quando termina.") LocalDateTime fim,
        @Size(max = 255, message = "Local muito longo.") String local,
        @Size(max = 2000, message = "Observação muito longa.") String descricao,
        @Min(value = 1, message = "Repetição inválida.") @Max(value = 2, message = "Repetição inválida.") Integer repeteSemanas,
        LocalDate repeteAte,
        Boolean avisar,
        Boolean publico) {
}
