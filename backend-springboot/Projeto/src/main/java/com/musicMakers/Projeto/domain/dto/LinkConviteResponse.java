package com.musicMakers.Projeto.domain.dto;

import java.time.LocalDateTime;

// Sem link valendo, vem tudo vazio.
public record LinkConviteResponse(String token, LocalDateTime expiraEm) {
}
