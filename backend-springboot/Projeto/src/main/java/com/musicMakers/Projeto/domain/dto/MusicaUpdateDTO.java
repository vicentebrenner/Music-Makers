package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// O que não vier fica como está. Texto vazio ou zero limpa o campo.
public record MusicaUpdateDTO(
        @Pattern(regexp = "(?s).*\\S.*", message = "Informe um nome de até 255 caracteres.") @Size(max = 255, message = "Informe um nome de até 255 caracteres.") String nome,
        @Size(max = 100, message = "Origem muito longa.") String origem,
        @Pattern(regexp = "NOVA|EM_ESTUDO|PRONTA", message = "Status inválido.") String status,
        @Size(max = 10, message = "Tom muito longo.") String tom,
        @Min(value = 0, message = "Andamento inválido.") @Max(value = 400, message = "Andamento inválido.") Integer bpm,
        @Min(value = 0, message = "Duração inválida.") @Max(value = 36000, message = "Duração inválida.") Integer duracao,
        @Size(max = 500, message = "Link muito longo.") @Pattern(regexp = "(https?://\\S+)?", message = "O link deve começar com http:// ou https://.") String link,
        @Pattern(regexp = "([0-9a-f]{32})?", message = "Valor inválido.") String capa,
        @Size(max = 20000, message = "Letra muito longa.") String letra,
        // A que a tela abriu. Sem ela, salva por cima
        Integer versao) {
}
