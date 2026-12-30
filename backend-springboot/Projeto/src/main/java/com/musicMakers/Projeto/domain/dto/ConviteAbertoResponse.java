package com.musicMakers.Projeto.domain.dto;

import java.time.LocalDateTime;

// O que vê quem abre o link de convite.
public record ConviteAbertoResponse(String banda, String generoMusical, String cidade, String estado, String foto, String cor, String convidou, LocalDateTime expiraEm, boolean jaParticipa) {
}
