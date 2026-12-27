package com.musicMakers.Projeto.domain.dto;

import com.musicMakers.Projeto.service.AdminControleService.Publico;
import com.musicMakers.Projeto.service.DenunciaService.Motivo;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// alvo é o que está no endereço da página: o @usuário, o endereço da banda ou o número da vaga
public record DenunciaRequest(
        @NotNull(message = "Dados inválidos.") Publico tipo,
        @NotBlank(message = "Dados inválidos.") String alvo,
        @NotNull(message = "Escolha o motivo.") Motivo motivo,
        @Size(max = 500, message = "O texto pode ter até 500 letras.") String detalhe) {
}
