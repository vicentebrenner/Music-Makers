package com.musicMakers.Projeto.domain.dto;

import jakarta.validation.constraints.Size;

public record ErroSiteRequest(@Size(max = 500) String mensagem, @Size(max = 4000) String pilha, @Size(max = 200) String pagina) {
}
