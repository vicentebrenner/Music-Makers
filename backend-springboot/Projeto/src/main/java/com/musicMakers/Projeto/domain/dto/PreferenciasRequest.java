package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Pattern;

public record PreferenciasRequest(
        @Pattern(regexp = TEMAS, message = "Valor inválido.") String tema,
        @Pattern(regexp = IDIOMAS, message = "Valor inválido.") String idioma) {

    static final String TEMAS = "claro|escuro";
    static final String IDIOMAS = "pt-BR|en";
}
