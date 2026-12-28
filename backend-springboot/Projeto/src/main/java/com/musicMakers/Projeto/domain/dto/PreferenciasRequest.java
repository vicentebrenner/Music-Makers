package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// O que não vier fica como está.
public record PreferenciasRequest(
        @Pattern(regexp = "(?s).*\\S.*", message = "Informe um nome de até 255 caracteres.") @Size(max = 255, message = "Informe um nome de até 255 caracteres.") String nome,
        @Pattern(regexp = IDIOMAS, message = "Valor inválido.") String idioma,
        @Pattern(regexp = "(\\b(TOM|BATIDA|DURACAO|LETRA|CIFRA|PLAYER|RELOGIO|SEGUIR)\\b,?){0,8}", message = "Valor inválido.") String palcoEscondido,
        @Pattern(regexp = "(\\b(NOVO|MUDOU|LEMBRETE)\\b,?){0,3}", message = "Valor inválido.") String emailsDesligados) {

    static final String IDIOMAS = "pt-BR|en";
}
