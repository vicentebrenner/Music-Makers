package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CadastroRequest(
        @NotBlank(message = "Informe o nome.") @Size(max = 255, message = "Nome muito longo.") String nome,
        @NotBlank(message = "Informe o e-mail.") @Email(message = "E-mail inválido.") @Size(max = 255, message = "E-mail muito longo.") String email,
        @NotNull(message = "Informe a senha.") @Size(min = 8, max = 72, message = "A senha deve ter de 8 a 72 caracteres.") String senha,
        @Pattern(regexp = "MUSICO|GESTOR", message = "Tipo de conta inválido.") String tipoUsuario,
        @Pattern(regexp = PreferenciasRequest.TEMAS, message = "Valor inválido.") String tema,
        @Pattern(regexp = PreferenciasRequest.IDIOMAS, message = "Valor inválido.") String idioma) {
}
