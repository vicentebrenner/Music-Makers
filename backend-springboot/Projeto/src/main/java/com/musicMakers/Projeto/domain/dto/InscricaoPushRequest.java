package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

// O formato que o navegador devolve em PushSubscription.toJSON()
public record InscricaoPushRequest(@NotBlank(message = "Aparelho inválido.") @Size(max = 1000, message = "Aparelho inválido.") String endpoint,
                                   @Valid @NotNull(message = "Aparelho inválido.") Chaves keys) {

    public record Chaves(@NotBlank(message = "Aparelho inválido.") @Size(max = 200, message = "Aparelho inválido.") String p256dh,
                         @NotBlank(message = "Aparelho inválido.") @Size(max = 100, message = "Aparelho inválido.") String auth) {
    }
}
