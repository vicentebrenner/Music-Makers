package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Evento;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

public record EventoRequest(
        @NotNull(message = "Informe o tipo.") Evento.Tipo tipo,
        @Size(max = 255, message = "Título muito longo.") String titulo,
        @NotNull(message = "Informe quando começa.") LocalDateTime inicio,
        @NotNull(message = "Informe quando termina.") LocalDateTime fim,
        @Size(max = 255, message = "Local muito longo.") String local,
        @Size(max = 2000, message = "Observação muito longa.") String descricao,
        LocalTime chegada,
        LocalTime passagem,
        // Todos os dias, quando repete. O horário é o mesmo em todos
        @Size(max = 160, message = "Muitas datas selecionadas. Escolha um período menor.") List<@NotNull(message = "Data inválida.") LocalDate> datas,
        Boolean avisar,
        Boolean publico,
        // A que a tela abriu. Sem ela, salva por cima
        Integer versao) {
}
