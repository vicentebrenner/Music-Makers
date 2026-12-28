package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.domain.entity.Arquivo;
import jakarta.validation.constraints.*;

public record ArquivoRequest(
        @NotNull(message = "Informe o tipo.") Arquivo.Tipo tipo,
        // A música ou, no comprovante, o lançamento.
        @NotNull(message = "Informe a que o arquivo pertence.") Long donoId,
        @NotBlank(message = "Informe o nome.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @NotNull(message = "Informe o tipo.") String formato,
        @NotNull(message = "O arquivo está vazio.") @Min(value = 1, message = "O arquivo está vazio.")
        @Max(value = 15 * 1024 * 1024, message = "O arquivo pode ter até 15 MB.") Long tamanho,
        // Vazio serve para a banda toda.
        @Size(max = 50, message = "Instrumento muito longo.") String instrumento) {
}
